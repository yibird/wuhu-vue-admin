<template>
  <a-slider
    :class="{ 'pointer-events-none': isDesign }"
    :disabled="!isDesign && disabled"
    :min="Number(node.componentProps.min ?? 0)"
    :max="Number(node.componentProps.max ?? 100)"
    :step="Number(node.componentProps.step ?? 1)"
    :value="sliderValue"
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

const sliderValue = computed(() => {
  if (isDesign.value) {
    return typeof props.node.defaultValue === 'number'
      ? props.node.defaultValue
      : 30
  }
  return typeof props.value === 'number' ? props.value : 0
})

function handleUpdate(next: number | number[]) {
  if (!isDesign.value) {
    emits('update:value', Array.isArray(next) ? next[0] : next)
  }
}
</script>
