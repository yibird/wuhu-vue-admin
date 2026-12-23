<template>
  <div class="grid grid-cols-2 gap-8">
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">小数精度</span>
      <a-input-number
        class="w-full"
        :min="0"
        :max="6"
        :value="Number(node.componentProps.precision ?? 0)"
        @update:value="
          (v: number | null) =>
            emits('patch-props', { precision: v ?? 0 }, 'precision')
        "
      />
    </label>
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">步进值</span>
      <a-input-number
        class="w-full"
        :min="0.01"
        :value="Number(node.componentProps.step ?? 1)"
        @update:value="
          (v: number | null) => emits('patch-props', { step: v ?? 1 }, 'step')
        "
      />
    </label>
    <label class="col-span-2 flex flex-col gap-6">
      <span class="text-13px text-secondary">单位后缀</span>
      <a-input
        :value="String(node.componentProps.unit ?? '')"
        placeholder="如：天 / 小时 / %"
        @update:value="
          (v: string) => emits('patch-props', { unit: String(v) }, 'unit')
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
