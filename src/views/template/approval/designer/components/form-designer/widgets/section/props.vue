<template>
  <label class="flex flex-col gap-6">
    <span class="text-13px text-secondary">副标题说明</span>
    <a-input
      :value="String(node.componentProps.subtitle ?? '')"
      placeholder="可选分组说明"
      @update:value="
        (v: string) => emits('patch-props', { subtitle: String(v) }, 'subtitle')
      "
    />
  </label>
  <div class="flex items-center justify-between gap-8 text-13px text-regular">
    <span>显示分组边框</span>
    <a-switch
      :checked="node.componentProps.bordered !== false"
      @update:checked="(c: boolean) => emits('patch-props', { bordered: c })"
    />
  </div>
  <div class="flex items-center justify-between gap-8 text-13px text-regular">
    <span>允许折叠分组</span>
    <a-switch
      :checked="Boolean(node.componentProps.collapsible)"
      @update:checked="(c: boolean) => emits('patch-props', { collapsible: c })"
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
