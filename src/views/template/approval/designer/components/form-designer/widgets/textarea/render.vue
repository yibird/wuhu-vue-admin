<template>
  <a-textarea
    :class="{ 'pointer-events-none': isDesign }"
    :rows="Number(node.componentProps.rows) || 3"
    :value="displayValue"
    :placeholder="placeholderText"
    :allow-clear="!isDesign && node.componentProps.allowClear !== false"
    :readonly="isDesign"
    :disabled="!isDesign && disabled"
    :show-count="Boolean(node.componentProps.showCount)"
    :maxlength="
      typeof node.validation?.maxLength === 'number'
        ? node.validation.maxLength
        : undefined
    "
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

const displayValue = computed(() => {
  const raw = isDesign.value ? props.node.defaultValue : props.value
  return typeof raw === 'string' ? raw : ''
})

const placeholderText = computed(() =>
  typeof props.node.componentProps.placeholder === 'string'
    ? props.node.componentProps.placeholder
    : '请输入'
)

function handleUpdate(next: string) {
  if (!isDesign.value) emits('update:value', next)
}
</script>
