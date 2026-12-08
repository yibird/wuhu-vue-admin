<template>
  <div class="flex flex-col gap-6">
    <span class="text-13px text-secondary">标题对齐</span>
    <a-segmented
      block
      :options="dividerAlignOptions"
      :value="String(node.componentProps.orientation ?? 'left')"
      @change="(v: unknown) => emits('patch-props', { orientation: String(v) })"
    />
  </div>
  <div class="flex items-center justify-between gap-8 text-13px text-regular">
    <span>虚线样式</span>
    <a-switch
      :checked="Boolean(node.componentProps.dashed)"
      @update:checked="(c: boolean) => emits('patch-props', { dashed: c })"
    />
  </div>
</template>

<script setup lang="ts">
import type { WidgetPropsPanelProps } from '../types'

defineProps<WidgetPropsPanelProps>()

const emits = defineEmits<{
  'patch-props': [patch: Record<string, unknown>, coalesceKey?: string]
}>()

const dividerAlignOptions = [
  { label: '居左', value: 'left' },
  { label: '居中', value: 'center' },
  { label: '居右', value: 'right' },
]
</script>
