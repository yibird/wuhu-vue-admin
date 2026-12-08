<template>
  <a-date-picker
    class="w-full"
    :class="{ 'pointer-events-none': isDesign }"
    show-time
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
  String(props.node.componentProps.format || 'YYYY-MM-DD HH:mm')
)
const placeholderText = computed(() =>
  typeof props.node.componentProps.placeholder === 'string'
    ? props.node.componentProps.placeholder
    : '请选择日期时间'
)

function handleChange(_date: unknown, dateStr: string | string[]) {
  if (!isDesign.value) {
    emits(
      'update:value',
      typeof dateStr === 'string' && dateStr ? dateStr : undefined
    )
  }
}
</script>
