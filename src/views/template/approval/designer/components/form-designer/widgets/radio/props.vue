<template>
  <div class="flex flex-col gap-6">
    <span class="text-13px text-secondary">展示风格</span>
    <a-segmented
      block
      :options="radioStyleOptions"
      :value="String(node.componentProps.optionStyle ?? 'default')"
      @change="(v: unknown) => emits('patch-props', { optionStyle: String(v) })"
    />
  </div>
</template>

<script setup lang="ts">
import type { WidgetPropsPanelProps } from '../types'

defineProps<WidgetPropsPanelProps>()

const emits = defineEmits<{
  'patch-props': [patch: Record<string, unknown>, coalesceKey?: string]
}>()

const radioStyleOptions = [
  { label: '普通单选', value: 'default' },
  { label: '按钮组', value: 'button' },
]
</script>
