<template>
  <div class="flex items-center justify-between gap-8 text-13px text-regular">
    <span>字数统计</span>
    <a-switch
      :checked="Boolean(node.componentProps.showCount)"
      @update:checked="(c: boolean) => emits('patch-props', { showCount: c })"
    />
  </div>
</template>

<script setup lang="ts">
import type { WidgetPropsPanelProps } from '../types'

defineProps<WidgetPropsPanelProps>()

const emits = defineEmits<{
  'patch-props': [patch: Record<string, unknown>, coalesceKey?: string]
}>()
</script>
