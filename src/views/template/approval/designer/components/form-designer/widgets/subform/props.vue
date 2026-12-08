<template>
  <label class="flex flex-col gap-6">
    <span class="text-13px text-secondary">新增按钮文案</span>
    <a-input
      :value="String(node.componentProps.addText ?? '新增一行')"
      @update:value="
        (v: string) => emits('patch-props', { addText: String(v) }, 'addText')
      "
    />
  </label>
  <label class="flex flex-col gap-6">
    <span class="text-13px text-secondary">最大行数上限</span>
    <a-input-number
      class="w-full"
      :min="1"
      :max="200"
      :value="Number(node.componentProps.maxRows ?? 50)"
      @update:value="
        (v: number | null) => emits('patch-props', { maxRows: v ?? 50 })
      "
    />
  </label>
  <div class="flex items-center justify-between gap-8 text-13px text-regular">
    <span>底部自动统计数字/金额列</span>
    <a-switch
      :checked="node.componentProps.showSummary !== false"
      @update:checked="(c: boolean) => emits('patch-props', { showSummary: c })"
    />
  </div>
</template>

<script setup lang="ts">
import type { WidgetPropsPanelProps } from '../types'

defineProps<WidgetPropsPanelProps>()

const emits = defineEmits<{
  'patch-props': [patch: Record<string, unknown>, coalesceKey?: string]
}>()
</script>
