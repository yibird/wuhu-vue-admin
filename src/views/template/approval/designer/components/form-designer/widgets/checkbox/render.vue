<template>
  <div
    class="min-h-32 flex items-center"
    :class="{ 'pointer-events-none': isDesign }"
  >
    <a-checkbox-group
      :disabled="!isDesign && disabled"
      :options="options"
      :value="checkedValues"
      @update:value="handleUpdate"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { normalizeOptions } from '../shared'
import type { WidgetRenderProps } from '../types'

const props = defineProps<WidgetRenderProps>()
const emits = defineEmits<{
  'update:value': [value: unknown]
}>()

const isDesign = computed(() => props.mode === 'design')
const options = computed(() =>
  normalizeOptions(props.node.componentProps.options)
)

const checkedValues = computed(() => {
  const raw = isDesign.value ? props.node.defaultValue : props.value
  return Array.isArray(raw) ? raw.map(String) : []
})

function handleUpdate(next: unknown) {
  if (!isDesign.value) emits('update:value', next)
}
</script>
