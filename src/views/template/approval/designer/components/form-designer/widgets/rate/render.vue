<template>
  <div
    class="min-h-32 flex items-center"
    :class="{ 'pointer-events-none': isDesign }"
  >
    <a-rate
      :disabled="!isDesign && disabled"
      :count="Number(node.componentProps.count ?? 5)"
      :allow-half="Boolean(node.componentProps.allowHalf)"
      :value="rateValue"
      @update:value="handleUpdate"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { WidgetRenderProps } from '../types'

const props = defineProps<WidgetRenderProps>()
const emits = defineEmits<{
  'update:value': [value: unknown]
}>()

const isDesign = computed(() => props.mode === 'design')

const rateValue = computed(() => {
  const raw = isDesign.value ? props.node.defaultValue : props.value
  return typeof raw === 'number' ? raw : 0
})

function handleUpdate(next: number) {
  if (!isDesign.value) emits('update:value', next)
}
</script>
