<template>
  <a-cascader
    class="w-full"
    :class="{ 'pointer-events-none': isDesign }"
    :size="size"
    :disabled="!isDesign && disabled"
    :allow-clear="!isDesign && node.componentProps.allowClear !== false"
    :multiple="Boolean(node.componentProps.multiple)"
    :options="cascaderOptions"
    :value="cascaderValue"
    :placeholder="placeholderText"
    @change="handleChange"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { buildCascaderTree, normalizeOptions } from '../shared'
import type { WidgetRenderProps } from '../types'

const props = defineProps<WidgetRenderProps>()
const emits = defineEmits<{
  'update:value': [value: unknown]
}>()

const isDesign = computed(() => props.mode === 'design')
const cascaderOptions = computed(() =>
  buildCascaderTree(normalizeOptions(props.node.componentProps.options))
)

const placeholderText = computed(() =>
  typeof props.node.componentProps.placeholder === 'string'
    ? props.node.componentProps.placeholder
    : '请选择级联项'
)

const cascaderValue = computed(() => {
  if (isDesign.value) return undefined
  return Array.isArray(props.value) ? props.value : undefined
})

function handleChange(next: unknown) {
  if (!isDesign.value) emits('update:value', next)
}
</script>
