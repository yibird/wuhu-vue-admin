<template>
  <div
    class="min-h-32 flex items-center"
    :class="{ 'pointer-events-none': isDesign }"
  >
    <a-switch
      :disabled="!isDesign && disabled"
      :checked="checkedValue"
      :checked-children="String(node.componentProps.checkedChildren ?? '')"
      :un-checked-children="String(node.componentProps.unCheckedChildren ?? '')"
      @update:checked="handleUpdate"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { WidgetRenderProps } from '../types'

const props = defineProps<WidgetRenderProps>()
const emits = defineEmits<{
  'update:value': [value: unknown]
}>()

const isDesign = computed(() => props.mode === 'design')
const checkedValue = computed(() =>
  Boolean(isDesign.value ? props.node.defaultValue : props.value)
)

function handleUpdate(next: boolean) {
  if (!isDesign.value) emits('update:value', Boolean(next))
}
</script>
