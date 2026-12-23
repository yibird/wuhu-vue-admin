<template>
  <div class="flex flex-col gap-6">
    <span class="text-13px text-secondary">提示风格</span>
    <a-select
      :options="alertTypeOptions"
      :value="String(node.componentProps.alertType ?? 'info')"
      @change="(v: unknown) => emits('patch-props', { alertType: String(v) })"
    />
  </div>
  <label class="flex flex-col gap-6">
    <span class="text-13px text-secondary">提示正文</span>
    <a-textarea
      :rows="3"
      :value="String(node.componentProps.content ?? '')"
      @update:value="
        (v: string) => emits('patch-props', { content: String(v) }, 'content')
      "
    />
  </label>
  <div class="flex items-center justify-between gap-8 text-13px text-regular">
    <span>显示图标</span>
    <a-switch
      :checked="node.componentProps.showIcon !== false"
      @update:checked="(c: boolean) => emits('patch-props', { showIcon: c })"
    />
  </div>
</template>

<script setup lang="ts">
import type { WidgetPropsPanelProps } from '../types'

defineProps<WidgetPropsPanelProps>()

const emits = defineEmits<{
  'patch-props': [patch: Record<string, unknown>, coalesceKey?: string]
}>()

const alertTypeOptions = [
  { label: '信息 (蓝色)', value: 'info' },
  { label: '成功 (绿色)', value: 'success' },
  { label: '警告 (黄色)', value: 'warning' },
  { label: '提示错误 (红色)', value: 'error' },
]
</script>
