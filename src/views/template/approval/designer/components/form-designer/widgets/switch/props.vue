<template>
  <div class="grid grid-cols-2 gap-8">
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">开启文案</span>
      <a-input
        :value="String(node.componentProps.checkedChildren ?? '')"
        @update:value="
          (v: string) =>
            emits(
              'patch-props',
              { checkedChildren: String(v) },
              'checkedChildren'
            )
        "
      />
    </label>
    <label class="flex flex-col gap-6">
      <span class="text-13px text-secondary">关闭文案</span>
      <a-input
        :value="String(node.componentProps.unCheckedChildren ?? '')"
        @update:value="
          (v: string) =>
            emits(
              'patch-props',
              { unCheckedChildren: String(v) },
              'unCheckedChildren'
            )
        "
      />
    </label>
  </div>
</template>

<script setup lang="ts">
import type { WidgetPropsPanelProps } from '../types'

defineProps<WidgetPropsPanelProps>()

const emits = defineEmits<{
  'patch-props': [patch: Record<string, unknown>, coalesceKey?: string]
}>()
</script>
