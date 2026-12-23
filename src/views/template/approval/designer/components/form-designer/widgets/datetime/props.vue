<template>
  <label class="flex flex-col gap-6">
    <span class="text-13px text-secondary">日期时间格式</span>
    <a-input
      :value="String(node.componentProps.format ?? 'YYYY-MM-DD HH:mm')"
      placeholder="YYYY-MM-DD HH:mm"
      @update:value="
        (v: string) => emits('patch-props', { format: String(v) }, 'format')
      "
    />
  </label>
</template>

<script setup lang="ts">
import type { WidgetPropsPanelProps } from '../types'

defineProps<WidgetPropsPanelProps>()

const emits = defineEmits<{
  'patch-props': [patch: Record<string, unknown>, coalesceKey?: string]
}>()
</script>
