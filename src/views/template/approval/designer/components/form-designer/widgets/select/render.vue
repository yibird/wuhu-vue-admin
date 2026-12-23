<template>
  <a-select
    class="w-full"
    :class="{ 'pointer-events-none': isDesign }"
    :size="size"
    :disabled="!isDesign && disabled"
    :allow-clear="!isDesign && node.componentProps.allowClear !== false"
    :mode="node.componentProps.multiple ? 'multiple' : undefined"
    :options="options"
    :value="selectValue"
    :placeholder="placeholderText"
    @change="handleChange"
  />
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

const placeholderText = computed(() =>
  typeof props.node.componentProps.placeholder === 'string'
    ? props.node.componentProps.placeholder
    : '请选择'
)

const selectValue = computed(() => {
  const raw = isDesign.value ? props.node.defaultValue : props.value
  if (props.node.componentProps.multiple) {
    return Array.isArray(raw) ? raw.map(String) : []
  }
  return typeof raw === 'string' && raw ? raw : undefined
})

function handleChange(next: unknown) {
  if (!isDesign.value) emits('update:value', next)
}
</script>
