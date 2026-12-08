<template>
  <div class="grid grid-cols-2 gap-8">
    <div class="flex flex-col gap-6">
      <span class="text-13px text-secondary">货币符号</span>
      <a-select
        :options="currencyOptions"
        :value="String(node.componentProps.currency ?? '¥')"
        @change="(v: unknown) => emits('patch-props', { currency: String(v) })"
      />
    </div>
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">小数精度</span>
      <a-input-number
        class="w-full"
        :min="0"
        :max="6"
        :value="Number(node.componentProps.precision ?? 2)"
        @update:value="
          (v: number | null) =>
            emits('patch-props', { precision: v ?? 2 }, 'precision')
        "
      />
    </label>
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">步进值</span>
      <a-input-number
        class="w-full"
        :min="0.01"
        :value="Number(node.componentProps.step ?? 100)"
        @update:value="
          (v: number | null) => emits('patch-props', { step: v ?? 100 }, 'step')
        "
      />
    </label>
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">单位后缀</span>
      <a-input
        :value="String(node.componentProps.unit ?? '')"
        placeholder="如：元 / 万元"
        @update:value="
          (v: string) => emits('patch-props', { unit: String(v) }, 'unit')
        "
      />
    </label>
  </div>

  <div class="flex items-center justify-between gap-8 text-13px text-regular">
    <span>显示人民币大写</span>
    <a-switch
      :checked="Boolean(node.componentProps.showChineseAmount)"
      @update:checked="
        (c: boolean) => emits('patch-props', { showChineseAmount: c })
      "
    />
  </div>
</template>

<script setup lang="ts">
import type { WidgetPropsPanelProps } from '../types'

defineProps<WidgetPropsPanelProps>()

const emits = defineEmits<{
  'patch-props': [patch: Record<string, unknown>, coalesceKey?: string]
}>()

const currencyOptions = [
  { label: '¥ 人民币', value: '¥' },
  { label: '$ 美元', value: '$' },
  { label: '€ 欧元', value: '€' },
  { label: 'HK$ 港币', value: 'HK$' },
]
</script>
