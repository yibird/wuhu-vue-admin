<template>
  <a-collapse
    v-bind="$attrs"
    :active-key="activeKeys"
    :bordered="bordered"
    :ghost="ghost"
    @change="handleChange"
  >
    <a-collapse-panel key="panel-1" :header="header">
      <slot />
    </a-collapse-panel>
  </a-collapse>
</template>

<script setup lang="ts">
import { shallowRef, watch } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    header?: string
    defaultExpanded?: boolean
    bordered?: boolean
    ghost?: boolean
  }>(),
  {
    header: '折叠面板标题',
    defaultExpanded: true,
    bordered: true,
    ghost: false,
  }
)

const emits = defineEmits<{
  change: [expanded: boolean]
}>()

const activeKeys = shallowRef<string[]>(
  props.defaultExpanded ? ['panel-1'] : []
)

watch(
  () => props.defaultExpanded,
  (expanded) => {
    activeKeys.value = expanded ? ['panel-1'] : []
  }
)

function handleChange(keys: string | number | (string | number)[]) {
  activeKeys.value = Array.isArray(keys)
    ? keys.map(String)
    : keys
      ? [String(keys)]
      : []
  emits('change', activeKeys.value.length > 0)
}
</script>
