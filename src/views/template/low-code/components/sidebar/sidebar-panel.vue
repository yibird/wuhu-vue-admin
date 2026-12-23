<template>
  <div class="lc-sidebar-shell" :class="{ 'is-collapsed': collapsed }">
    <!-- Marsview 风格左侧垂直导航条 -->
    <nav class="lc-activity-rail" aria-label="低代码工作区导航">
      <div class="grid gap-4">
        <a-tooltip
          v-for="item in railItems"
          :key="item.key"
          :title="item.label"
          placement="right"
        >
          <button
            class="lc-rail-btn"
            :class="{ 'is-active': !collapsed && activeTab === item.key }"
            type="button"
            @click="selectTab(item.key)"
          >
            <Icon :name="item.icon" :size="18" />
            <span class="lc-rail-btn__label">{{ item.short }}</span>
          </button>
        </a-tooltip>
      </div>

      <div class="mt-auto grid gap-4 pt-8 border-0 b-t-1-secondary">
        <a-tooltip title="物料中心（在线代码/远程物料）" placement="right">
          <button
            class="lc-rail-btn"
            type="button"
            @click="emits('open-materials')"
          >
            <Icon name="i-lucide:package-plus" :size="18" />
            <span class="lc-rail-btn__label">扩展</span>
          </button>
        </a-tooltip>
        <a-tooltip
          :title="collapsed ? '展开侧边栏' : '收起侧边栏'"
          placement="right"
        >
          <button
            class="lc-rail-btn"
            type="button"
            @click="collapsed = !collapsed"
          >
            <Icon
              :name="
                collapsed
                  ? 'i-lucide:panel-left-open'
                  : 'i-lucide:panel-left-close'
              "
              :size="18"
            />
          </button>
        </a-tooltip>
      </div>
    </nav>

    <!-- 停靠面板内容区 -->
    <div v-show="!collapsed" class="lc-sidebar-pane">
      <PalettePanel v-show="activeTab === 'palette'" class="min-h-0 h-full" />
      <OutlineTree v-show="activeTab === 'outline'" class="min-h-0 h-full" />
      <PagesPanel v-show="activeTab === 'pages'" class="min-h-0 h-full" />
      <ApiPanel v-show="activeTab === 'apis'" class="min-h-0 h-full" />
      <VariablesPanel
        v-show="activeTab === 'variables'"
        class="min-h-0 h-full"
      />
      <CodePanel
        v-show="activeTab === 'code'"
        class="min-h-0 h-full"
        @open-source="emits('open-source')"
      />
      <MembersPanel v-show="activeTab === 'members'" class="min-h-0 h-full" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import { Icon } from '@/components/icon'
import ApiPanel from './api-panel.vue'
import CodePanel from './code-panel.vue'
import MembersPanel from './members-panel.vue'
import OutlineTree from './outline-tree.vue'
import PagesPanel from './pages-panel.vue'
import PalettePanel from './palette-panel.vue'
import VariablesPanel from './variables-panel.vue'

type SidebarTab =
  | 'palette'
  | 'outline'
  | 'pages'
  | 'apis'
  | 'variables'
  | 'code'
  | 'members'

const emits = defineEmits<{
  'open-source': []
  'open-materials': []
}>()

const railItems: {
  key: SidebarTab
  label: string
  short: string
  icon: string
}[] = [
  {
    key: 'palette',
    label: '组件物料库',
    short: '物料',
    icon: 'i-lucide:blocks',
  },
  {
    key: 'outline',
    label: '组件大纲树',
    short: '大纲',
    icon: 'i-lucide:list-tree',
  },
  {
    key: 'pages',
    label: '页面与场景模板',
    short: '页面',
    icon: 'i-lucide:files',
  },
  {
    key: 'apis',
    label: '接口管理 (API)',
    short: '接口',
    icon: 'i-lucide:plug-zap',
  },
  {
    key: 'variables',
    label: '变量状态管理',
    short: '变量',
    icon: 'i-lucide:variable',
  },
  {
    key: 'code',
    label: '页面源码与 CSS',
    short: '源码',
    icon: 'i-lucide:code-2',
  },
  {
    key: 'members',
    label: '成员与访问权限',
    short: '权限',
    icon: 'i-lucide:shield-check',
  },
]

const activeTab = shallowRef<SidebarTab>('palette')
const collapsed = shallowRef(false)

function selectTab(key: SidebarTab) {
  activeTab.value = key
  collapsed.value = false
}
</script>

<style scoped lang="less">
.lc-sidebar-shell {
  display: flex;
  width: 332px;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  transition: width 160ms ease;

  &.is-collapsed {
    width: 64px;
  }
}

.lc-activity-rail {
  box-sizing: border-box;
  display: flex;
  flex: none;
  flex-direction: column;
  width: 64px;
  padding: 8px 6px;
  background: rgb(var(--w-bg-container));
  border-right: 1px solid rgb(var(--w-border-secondary));
}

.lc-sidebar-shell.is-collapsed .lc-activity-rail {
  border-right: 0;
}

.lc-rail-btn {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 8px 4px;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 7px;
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    color: rgb(var(--w-text-main));
    background: rgb(var(--w-bg-hover));
  }

  &.is-active {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 10%);

    &::before {
      position: absolute;
      top: 8px;
      bottom: 8px;
      left: -6px;
      width: 3px;
      content: '';
      background: rgb(var(--w-color-primary));
      border-radius: 0 3px 3px 0;
    }
  }
}

.lc-rail-btn__label {
  font-size: 12px;
  font-weight: 500;
  line-height: 1.25;
}

.lc-sidebar-pane {
  flex: 1;
  width: 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
</style>
