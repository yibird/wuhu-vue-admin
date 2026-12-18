<template>
  <a-form-item v-bind="formItemProps">
    <slot
      name="field"
      :item="item"
      :value="getValue(item.name)"
      :index="index"
      :setValue="setItemValue"
    >
      <component
        :is="control?.component"
        v-if="control"
        v-bind="componentBindings"
      />
    </slot>
  </a-form-item>
</template>

<script lang="ts" setup>
import omit from 'es-toolkit/compat/omit'
import { getFormBuilderControl } from './registry'
import type { FormBuilderItem } from './types'

const { item, index, getValue, setValue } = defineProps<{
  item: FormBuilderItem
  index: number
  getValue: (path: string) => unknown
  setValue: (path: string, value: unknown) => void
}>()

/**
 * 表单项属性
 *
 * component / slot / grid 是 FormBuilder 自己的配置,不传给 a-form-item。
 */
const formItemProps = computed(() => omit(item, ['component', 'slot', 'grid']))

/**
 * 当前表单项对应的控件
 */
const control = computed(() =>
  item.component ? getFormBuilderControl(item.component.type) : undefined
)

/**
 * 控件双向绑定
 *
 * Antdv 大多数控件使用 value,Switch/Checkbox/Radio 使用 checked,
 * Upload 使用 fileList。
 */
const modelBindings = computed(() => {
  const prop = control.value?.valueProp ?? 'value'

  return {
    [prop]: getValue(item.name),
    [`onUpdate:${prop}`]: setItemValue,
  }
})

/**
 * 控件属性
 *
 * 模型绑定放在 schema 属性之后,避免被 props 覆盖。
 */
const componentBindings = computed(() => ({
  ...item.component?.props,
  ...modelBindings.value,
}))

/**
 * 写入当前字段值
 */
const setItemValue = (value: unknown) => {
  setValue(item.name, value)
}
</script>
