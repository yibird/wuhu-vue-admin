<template>
  <div class="grid grid-cols-2 gap-8">
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">最大数量</span>
      <a-input-number
        class="w-full"
        :min="1"
        :max="30"
        :value="Number(node.componentProps.maxCount ?? 5)"
        @update:value="
          (v: number | null) => emits('patch-props', { maxCount: v ?? 5 })
        "
      />
    </label>
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">单文件上限 (MB)</span>
      <a-input-number
        class="w-full"
        :min="1"
        :max="200"
        :value="Number(node.componentProps.maxSizeMB ?? 20)"
        @update:value="
          (v: number | null) => emits('patch-props', { maxSizeMB: v ?? 20 })
        "
      />
    </label>
  </div>
  <label class="flex flex-col gap-6">
    <span class="text-13px text-secondary">允许格式 (accept)</span>
    <a-input
      :value="String(node.componentProps.accept ?? '')"
      placeholder=".pdf,.doc,.png"
      @update:value="
        (v: string) => emits('patch-props', { accept: String(v) }, 'accept')
      "
    />
  </label>
  <label class="flex flex-col gap-6">
    <span class="text-13px text-secondary">上传提示说明</span>
    <a-input
      :value="String(node.componentProps.tip ?? '')"
      @update:value="
        (v: string) => emits('patch-props', { tip: String(v) }, 'tip')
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
