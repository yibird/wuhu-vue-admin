<template>
  <div
    class="min-h-32 flex items-center"
    :class="{ 'pointer-events-none': isDesign }"
  >
    <a-radio-group
      :disabled="!isDesign && disabled"
      :options="options"
      :option-type="isButtonStyle ? 'button' : 'default'"
      :button-style="isButtonStyle ? 'solid' : 'outline'"
      :value="radioValue"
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
const isButtonStyle = computed(
  () => props.node.componentProps.optionStyle === 'button'
)
const options = computed(() =>
  normalizeOptions(props.node.componentProps.options)
)

const radioValue = computed(() => {
  const raw = isDesign.value ? props.node.defaultValue : props.value
  return typeof raw === 'string' && raw ? raw : undefined
})

function handleUpdate(next: unknown) {
  if (!isDesign.value) emits('update:value', next)
}
</script>
