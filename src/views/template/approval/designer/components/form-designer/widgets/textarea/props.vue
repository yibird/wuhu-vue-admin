<template>
  <label class="flex flex-col gap-6">
    <span class="text-13px text-secondary">默认行数</span>
    <a-input-number
      class="w-full"
      :min="2"
      :max="12"
      :value="Number(node.componentProps.rows ?? 3)"
      @update:value="
        (v: number | null) => emits('patch-props', { rows: v ?? 3 }, 'rows')
      "
    />
  </label>
  <div class="flex items-center justify-between gap-8 text-13px text-regular">
    <span>字数统计</span>
    <a-switch
      :checked="Boolean(node.componentProps.showCount)"
      @update:checked="(c: boolean) => emits('patch-props', { showCount: c })"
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
