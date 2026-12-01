<template>
  <a-form-item v-bind="item">
    <component
      :is="getComponent(item)"
      v-bind="item.component?.props"
      :value="getValue(item.name)"
      @update:value="setValue(item.name, $event)"
    />
  </a-form-item>
</template>
<script lang="ts" setup>
import { COMPONENTS } from './constant'
import type { FormBuilderItem } from './types'

const { item, getValue, setValue } = defineProps<{
  item: FormBuilderItem
  getValue: (path: string) => unknown
  setValue: (path: string, value: unknown) => void
}>()

/**
 * 获取表单项组件
 */
const getComponent = (item: FormBuilderItem) => {
  if (!item.component) return
  return COMPONENTS[item.component.type]
}
</script>
