<template>
  <a-form ref="formRef" v-bind="formProps" :model="model">
    <a-row v-if="grid" v-bind="grid">
      <a-col v-for="(item, index) in items" :key="item.name" v-bind="item.grid">
        <FormItem
          :key="item.name"
          :index="index"
          :getValue="getItemValue"
          :setValue="setItemValue"
          :item="item"
        >
          <template v-if="hasFieldSlot(item)" #field="scope">
            <slot :name="`field-${item.slot}`" v-bind="scope" />
          </template>
        </FormItem>
      </a-col>
    </a-row>
    <template v-else>
      <FormItem
        v-for="(item, index) in items"
        :key="item.name"
        :index="index"
        :getValue="getItemValue"
        :setValue="setItemValue"
        :item="item"
      >
        <template v-if="hasFieldSlot(item)" #field="scope">
          <slot :name="`field-${item.slot}`" v-bind="scope" />
        </template>
      </FormItem>
    </template>
  </a-form>
</template>

<script setup lang="ts" generic="Values extends Record<string, any>">
import cloneDeep from 'es-toolkit/compat/cloneDeep'
import get from 'es-toolkit/compat/get'
import omit from 'es-toolkit/compat/omit'
import set from 'es-toolkit/compat/set'
import FormItem from './item.vue'
import type {
  FormBuilderComponent,
  FormBuilderFieldSlotScope,
  FormBuilderInstance,
  FormBuilderItem,
  FormBuilderProps,
} from './types'
import type { FormInstance } from 'antdv-next'

const props = defineProps<FormBuilderProps>()
const model = defineModel<Values>('model', {
  required: true,
})

defineSlots<{
  [key: `field-${string}`]: (scope: FormBuilderFieldSlotScope) => any
}>()

const slots = useSlots()

const formRef = ref<FormInstance<Values>>()
const items = ref<FormBuilderItem[]>([])
/**
 * 除 items / model / grid / expanded 外的 FormProps,透传给 a-form
 *
 * items、grid、expanded 是 FormBuilder 自己的配置,a-form 不认识,
 * 透传过去只会渲染成无意义的属性。
 */
const formProps = computed(() =>
  omit(props, ['items', 'model', 'grid', 'expanded'])
)

/**
 * 表单项映射表
 */
const formItemMap = computed(() => {
  return new Map(items.value.map((item) => [item.name, item]))
})

/**
 * 是否提供了对应的字段插槽
 */
const hasFieldSlot = (item: FormBuilderItem) => {
  return Boolean(item.slot && slots[`field-${item.slot}`])
}

const getItemValue = (path: string) => {
  return get(model.value, path)
}
const setItemValue = (path: string, value: unknown) => {
  set(model.value, path, value)
}

/**
 * 同步表单项配置
 */
watch(
  () => props.items,
  (value) => {
    items.value = cloneDeep(value) ?? []
  },
  { immediate: true }
)

const getItem = (name: string) => formItemMap.value.get(name)

defineExpose<FormBuilderInstance<Values>>({
  /**
   * 获取表单实例
   */
  getForm() {
    return formRef.value
  },

  /**
   * 获取表单项组件配置
   */
  getComponent(name: string) {
    return getItem(name)?.component
  },

  /**
   * 设置表单项组件配置
   */
  setComponent(name: string, component: FormBuilderComponent) {
    const item = getItem(name)
    if (item) {
      item.component = component
    }
  },

  /**
   * 获取表单项组件属性
   */
  getComponentProps(name: string) {
    return getItem(name)?.component?.props
  },

  /**
   * 设置表单项组件属性
   */
  setComponentProps(name: string, props: Record<string, unknown> | null) {
    const item = getItem(name)
    if (item?.component) {
      item.component.props = {
        ...item.component.props,
        ...props,
      }
    }
  },
})
</script>
