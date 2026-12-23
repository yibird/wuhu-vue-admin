<template>
  <a-input-number
    class="w-full"
    :class="{ 'pointer-events-none': isDesign }"
    :size="size"
    :value="numericValue"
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
</template>

<script setup lang="ts">
import { computed } from 'vue'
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
    : '请输入数字'
})

function handleUpdate(next: number | null) {
  if (!isDesign.value) emits('update:value', next ?? undefined)
}
</script>
