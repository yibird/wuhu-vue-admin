<template>
  <div
    class="min-h-32 flex items-center gap-8"
    :class="{ 'pointer-events-none': isDesign }"
  >
    <span
      v-if="isDesign"
      class="size-26 inline-block rounded-5 b-1-regular shadow-xs"
      :style="{ backgroundColor: colorValue }"
    />
    <input
      v-else
      type="color"
      :disabled="disabled"
      :value="colorValue"
      class="h-32 w-48 cursor-pointer rounded-6 b-1-regular bg-transparent p-2"
      @input="handleInput"
    />
    <span
      class="text-secondary font-mono"
      :class="isDesign ? 'text-12px' : 'text-13px'"
    >
      {{ colorValue }}
    </span>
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

const colorValue = computed(() => {
  const raw = isDesign.value ? props.node.defaultValue : props.value
  return typeof raw === 'string' && raw ? raw : '#1677ff'
})

function handleInput(event: Event) {
  if (!isDesign.value) {
    emits('update:value', (event.target as HTMLInputElement).value)
  }
}
</script>
