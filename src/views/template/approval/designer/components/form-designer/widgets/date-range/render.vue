<template>
  <a-range-picker
    class="w-full"
    :class="{ 'pointer-events-none': isDesign }"
    :size="size"
    :disabled="!isDesign && disabled"
    :allow-clear="!isDesign && node.componentProps.allowClear !== false"
    :format="formatText"
    :value="isDesign ? undefined : toDayjsRangeValue(value, formatText)"
    @change="handleChange"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { toDayjsRangeValue } from '../shared'
import type { WidgetRenderProps } from '../types'

const props = defineProps<WidgetRenderProps>()
const emits = defineEmits<{
  'update:value': [value: unknown]
}>()

const isDesign = computed(() => props.mode === 'design')
const formatText = computed(() =>
  String(props.node.componentProps.format || 'YYYY-MM-DD')
)

function handleChange(_dates: unknown, dateStrs: [string, string]) {
  if (!isDesign.value) {
    emits('update:value', dateStrs?.[0] && dateStrs?.[1] ? dateStrs : undefined)
  }
}
</script>
