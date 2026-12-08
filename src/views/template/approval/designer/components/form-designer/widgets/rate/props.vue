<template>
  <label class="flex flex-col gap-6">
    <span class="text-13px text-secondary">总星数</span>
    <a-input-number
      class="w-full"
      :min="3"
      :max="10"
      :value="Number(node.componentProps.count ?? 5)"
      @update:value="
        (v: number | null) => emits('patch-props', { count: v ?? 5 })
      "
    />
  </label>
  <div class="flex items-center justify-between gap-8 text-13px text-regular">
    <span>允许半星</span>
    <a-switch
      :checked="Boolean(node.componentProps.allowHalf)"
      @update:checked="(c: boolean) => emits('patch-props', { allowHalf: c })"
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
