<template>
  <a-modal
    :open="open"
    :footer="null"
    :width="'min(1440px, 94vw)'"
    :styles="{ body: { padding: 0 } }"
    title="实时运行预览"
    @cancel="emits('close')"
  >
    <div class="flex-y-center gap-10 border-0 b-b-1-secondary px-14 py-10">
      <span class="text-xs text-muted">
        使用真实 Runtime
        引擎渲染，所有交互事件、表单绑定、查询与远程物料均实时生效
      </span>

      <div class="ml-auto flex-y-center gap-8">
        <a-select
          :value="designer.activePageId.value"
          class="w-136px"
          :options="pageOptions"
          @change="designer.setActivePage(String($event))"
        />
        <a-select
          :value="String(designer.previewUser.role)"
          class="w-124px"
          :options="roleOptions"
          @change="onRoleChange"
        />
        <a-select
          :value="designer.previewDevice.value"
          class="w-136px"
          :options="deviceOptions"
          @change="designer.setDevice($event as never)"
        />
        <a-button @click="refresh">
          <template #icon
            ><Icon name="i-lucide:refresh-cw" :size="12"
          /></template>
          刷新数据
        </a-button>
      </div>
    </div>

    <div class="max-h-[76vh] min-h-[360px] overflow-auto bg-page p-20">
      <div
        v-if="!allowed"
        class="mx-auto flex max-w-520px flex-col items-center gap-10 rounded-10 b-1-secondary bg-container p-40"
      >
        <Icon name="i-lucide:shield-x" :size="32" class="text-error" />
        <div class="text-sm text-main font-600">当前角色无权访问该页面</div>
        <div class="text-xs text-secondary">
          可在「数据与逻辑 → 权限」中配置角色访问范围
        </div>
      </div>

      <a-config-provider v-else :theme="antdTheme">
        <div
          class="mx-auto overflow-hidden rounded-10 b-1-secondary bg-container shadow-card"
          :style="deviceStyle"
        >
          <SchemaRenderer
            :runtime="designer.runtime"
            :components="previewComponents"
          />
        </div>
      </a-config-provider>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'
import { SchemaRenderer } from './runtime'
import { useDesignerContext } from '../hooks'
import { DEVICE_PRESETS } from '../types'

const props = defineProps<{ open: boolean }>()
const emits = defineEmits<{ close: [] }>()

const designer = useDesignerContext()

const previewComponents = computed(() => {
  if (!props.open) return []
  designer.activeDoc.value.structureVersion.value
  return designer.activeDoc.value.toTree()
})

const pageOptions = computed(() =>
  designer.pagesMeta.value.map((page) => ({
    label: page.name,
    value: page.id,
    disabled: !designer.runtime.canAccessPage(page.id),
  }))
)

const roleOptions = computed(() => {
  const roles = designer.permissions.value.roles ?? []
  const options = roles.map((role) => ({
    label: role.name,
    value: role.id,
  }))
  if (!options.some((item) => item.value === 'admin')) {
    options.unshift({ label: '管理员', value: 'admin' })
  }
  return options
})

const deviceOptions = computed(() =>
  DEVICE_PRESETS.map((preset) => ({
    label:
      preset.value === 'custom'
        ? '自定义'
        : `${preset.label} ${preset.width}×${preset.height}`,
    value: preset.value,
  }))
)

const allowed = computed(() =>
  designer.runtime.canAccessPage(designer.activePageId.value)
)

const antdTheme = computed(() => {
  const color = designer.theme.value.primaryColor
  const radius = designer.theme.value.borderRadius
  return {
    token: {
      ...(color && /^#[0-9a-fA-F]{6}$/.test(color)
        ? { colorPrimary: color }
        : {}),
      ...(typeof radius === 'number' ? { borderRadius: radius } : {}),
    },
  }
})

const deviceStyle = computed(() => {
  const size = designer.deviceSize.value
  return {
    width: `${size.width}px`,
    minHeight: `${Math.min(size.height, 860)}px`,
  }
})

function onRoleChange(value: unknown) {
  designer.previewUser.role = String(value)
}

function refresh() {
  designer.runtime.refreshAutoQueries()
}
</script>
