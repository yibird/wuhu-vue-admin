<template>
  <View :full="true" :padding="0">
    <div class="h-full min-h-0 bg-page p-10">
      <div class="h-full min-h-0 flex overflow-hidden bg-container">
        <div
          class="w-90 shrink-0 overflow-y-auto px-8 py-12 flex flex-col items-center gap-8 b-r-1-muted"
        >
          <button
            v-for="item in items"
            :key="item.key"
            type="button"
            :class="[
              'reset-button w-full flex flex-col items-center gap-6 rounded-6 py-12 motion-press',
              item.key === activeKey
                ? 'bg-selected text-primary'
                : 'text-secondary hover:bg-active hover:text-main',
            ]"
            :aria-label="item.label"
            :aria-pressed="item.key === activeKey"
            :title="item.label"
            @click="selectItem(item)"
          >
            <Icon :name="item.icon" :size="20" />
            <span class="text-xs">{{ item.label }}</span>
          </button>
        </div>

        <div
          v-if="activeItem.children"
          class="w-280 shrink-0 overflow-y-auto px-10 py-16 flex flex-col gap-8 b-r-1-muted max-sm:w-160"
        >
          <button
            v-for="child in activeItem.children"
            :key="child.key"
            type="button"
            :class="[
              'reset-button px-12 py-10 flex items-center rounded-6 motion-press',
              child.key === activeChildKey
                ? 'bg-selected text-primary'
                : 'text-main hover:bg-active',
            ]"
            :aria-pressed="child.key === activeChildKey"
            :title="child.label"
            @click="activeChildKey = child.key"
          >
            <Icon :name="child.icon" :size="18" />
            <span class="ml-8 text-sm">{{ child.label }}</span>
          </button>
        </div>

        <div class="h-full min-w-0 flex-1 py-20 max-sm:py-12">
          <Transition name="slide-right" mode="out-in">
            <div :key="contentKey" class="h-full">
              <component :is="activeComponent" v-bind="activeProps" />
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </View>
</template>
<script lang="ts" setup>
import { NOTIFY_CHANNELS, SSO_PROVIDERS, STORAGE_PROVIDERS } from './constants'
import {
  App,
  Security,
  Login,
  Mail,
  Sms,
  Notify,
  Oss,
  Client,
  Sso,
} from './components'
import type { Component } from 'vue'

interface ConfigChild {
  /**
   * @desc 子项标识
   */
  key: string
  /**
   * @desc 子项名称
   */
  label: string
  /**
   * @desc 子项图标
   */
  icon: string
  /**
   * @desc 子项对应的配置面板
   */
  component: Component
  /**
   * @desc 传给面板的额外属性,例如 SSO 的渠道标识
   */
  props?: Record<string, unknown>
}

interface ConfigItem {
  /**
   * @desc 配置项标识
   */
  key: string
  /**
   * @desc 配置项名称
   */
  label: string
  /**
   * @desc 操作栏图标
   */
  icon: string
  /**
   * @desc 无二级菜单时直接渲染的面板
   */
  component?: Component
  /**
   * @desc 二级菜单,存在时在操作栏右侧多渲染一列
   */
  children?: ConfigChild[]
}

const items: ConfigItem[] = [
  {
    key: 'basic',
    label: '基本配置',
    icon: 'i-lucide:settings-2',
    children: [
      {
        key: 'app',
        label: '网站配置',
        icon: 'i-lucide:layout-grid',
        component: App,
      },
      {
        key: 'security',
        label: '安全配置',
        icon: 'i-lucide:shield-ellipsis',
        component: Security,
      },
      {
        key: 'login',
        label: '登录配置',
        icon: 'i-lucide:key',
        component: Login,
      },
    ],
  },
  {
    key: 'sso',
    label: 'SSO 配置',
    icon: 'i-lucide:key-round',
    children: SSO_PROVIDERS.map(({ key, label, icon }) => ({
      key,
      label,
      icon,
      component: Sso,
      props: { provider: key },
    })),
  },
  {
    key: 'notify',
    label: '通知配置',
    icon: 'i-lucide:bell-ring',
    children: [
      {
        key: 'mail',
        label: '邮件配置',
        icon: 'i-lucide:mail',
        component: Mail,
      },
      {
        key: 'sms',
        label: '短信配置',
        icon: 'i-lucide:message-circle-more',
        component: Sms,
      },
      ...NOTIFY_CHANNELS.map(({ key, label, icon }) => ({
        key,
        label,
        icon,
        component: Notify,
        props: { provider: key },
      })),
    ],
  },
  {
    key: 'storage',
    label: '存储配置',
    icon: 'i-lucide:database',
    children: STORAGE_PROVIDERS.map(({ key, label, icon }) => ({
      key,
      label,
      icon,
      component: Oss,
      props: { provider: key },
    })),
  },
  {
    key: 'client',
    label: '客户端配置',
    icon: 'i-lucide:pyramid',
    component: Client,
  },
]

const activeKey = shallowRef(items[0].key)

const activeChildKey = shallowRef(items[0].children?.[0]?.key ?? '')

const activeItem = computed(
  () => items.find((item) => item.key === activeKey.value) ?? items[0]
)

const activeChild = computed(() =>
  activeItem.value.children?.find((child) => child.key === activeChildKey.value)
)

const activeComponent = computed(
  () => activeChild.value?.component ?? activeItem.value.component
)

const activeProps = computed(() => activeChild.value?.props ?? {})

const contentKey = computed(() => `${activeKey.value}:${activeChildKey.value}`)

function selectItem(item: ConfigItem) {
  activeKey.value = item.key
  activeChildKey.value = item.children?.[0]?.key ?? ''
}
</script>
