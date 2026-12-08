<template>
  <div
    class="w-full flex flex-col gap-4"
    :class="{ 'pointer-events-none': isDesign }"
  >
    <a-input-number
      class="w-full"
      :size="size"
      :value="numericValue"
      :prefix="String(node.componentProps.currency || '¥')"
      :suffix="unitText || undefined"
      :placeholder="resolvedPlaceholder"
      :min="isDesign ? undefined : node.validation?.min"
      :max="isDesign ? undefined : node.validation?.max"
      :step="Number(node.componentProps.step ?? 1)"
      :precision="
        typeof node.componentProps.precision === 'number'
          ? node.componentProps.precision
          : undefined
      "
      :readonly="isDesign"
      :disabled="!isDesign && (disabled || isFormula)"
      @update:value="handleUpdate"
    />
    <span
      v-if="showChineseText"
      class="text-secondary"
      :class="isDesign ? 'text-11px' : 'text-12px'"
    >
      大写：{{ chineseText }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { numberToChineseCurrency } from '../../formula'
import type { WidgetRenderProps } from '../types'

const props = defineProps<WidgetRenderProps>()
const emits = defineEmits<{
  'update:value': [value: unknown]
}>()

const isDesign = computed(() => props.mode === 'design')
const isFormula = computed(() => Boolean(props.node.formula?.trim()))

const numericValue = computed(() => {
  const raw = isDesign.value ? props.node.defaultValue : props.value
  return typeof raw === 'number' ? raw : undefined
})

const unitText = computed(() =>
  typeof props.node.componentProps.unit === 'string'
    ? props.node.componentProps.unit.trim()
    : ''
)

const resolvedPlaceholder = computed(() => {
  if (isFormula.value) {
    return isDesign.value ? `自动计算：${props.node.formula}` : '自动计算'
  }
  return typeof props.node.componentProps.placeholder === 'string'
    ? props.node.componentProps.placeholder
    : '请输入金额'
})

const chineseText = computed(() => {
  if (typeof numericValue.value === 'number') {
    return numberToChineseCurrency(numericValue.value)
  }
  return isDesign.value ? '输入金额后自动转换人民币大写' : ''
})

const showChineseText = computed(
  () =>
    Boolean(props.node.componentProps.showChineseAmount) &&
    Boolean(chineseText.value)
)

function handleUpdate(next: number | null) {
  if (!isDesign.value) emits('update:value', next ?? undefined)
}
</script>
