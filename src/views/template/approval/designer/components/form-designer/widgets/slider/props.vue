<template>
  <div class="grid grid-cols-3 gap-6">
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">最小值</span>
      <a-input-number
        class="w-full"
        :value="Number(node.componentProps.min ?? 0)"
        @update:value="
          (v: number | null) => emits('patch-props', { min: v ?? 0 })
        "
      />
    </label>
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">最大值</span>
      <a-input-number
        class="w-full"
        :value="Number(node.componentProps.max ?? 100)"
        @update:value="
          (v: number | null) => emits('patch-props', { max: v ?? 100 })
        "
      />
    </label>
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">步长</span>
      <a-input-number
        class="w-full"
        :min="1"
        :value="Number(node.componentProps.step ?? 1)"
        @update:value="
          (v: number | null) => emits('patch-props', { step: v ?? 1 })
        "
      />
    </label>
  </div>
</template>

<script setup lang="ts">
import type { WidgetPropsPanelProps } from '../types'

defineProps<WidgetPropsPanelProps>()

const emits = defineEmits<{
  'patch-props': [patch: Record<string, unknown>, coalesceKey?: string]
}>()
</script>
