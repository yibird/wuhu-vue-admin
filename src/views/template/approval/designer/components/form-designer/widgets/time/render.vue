<template>
  <a-time-picker
    class="w-full"
    :class="{ 'pointer-events-none': isDesign }"
    :size="size"
    :disabled="!isDesign && disabled"
    :allow-clear="!isDesign && node.componentProps.allowClear !== false"
    :format="formatText"
    :value="isDesign ? undefined : toDayjsValue(value, formatText)"
    :placeholder="placeholderText"
    @change="handleChange"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { toDayjsValue } from '../shared'
import type { WidgetRenderProps } from '../types'

const props = defineProps<WidgetRenderProps>()
const emits = defineEmits<{
  'update:value': [value: unknown]
}>()

const isDesign = computed(() => props.mode === 'design')
const formatText = computed(() =>
  String(props.node.componentProps.format || 'HH:mm')
)
const placeholderText = computed(() =>
  typeof props.node.componentProps.placeholder === 'string'
    ? props.node.componentProps.placeholder
    : '请选择时间'
)

function handleChange(_time: unknown, timeStr: string | string[]) {
  if (!isDesign.value) {
    emits(
      'update:value',
      typeof timeStr === 'string' && timeStr ? timeStr : undefined
    )
  }
}
</script>
