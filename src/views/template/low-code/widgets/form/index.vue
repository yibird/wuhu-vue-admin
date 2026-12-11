<template>
  <a-form
    ref="formRef"
    v-bind="$attrs"
    :layout="layout"
    :label-align="antdLabelAlign"
    :colon="colon"
    :required-mark="requiredMark"
    :model="resolvedModel"
    @finish="emits('finish', $event)"
    @finish-failed="emits('finishFailed', $event)"
  >
    <slot />
  </a-form>
</template>

<script setup lang="ts">
import { computed, reactive, shallowRef } from 'vue'
import type { Ref } from 'vue'
import {
  provideWidgetFormModel,
  useExposeWidgetMethods,
} from '../../config/sdk'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    layout?: 'horizontal' | 'vertical' | 'inline'
    labelAlign?: 'left' | 'right'
    colon?: boolean
    requiredMark?: boolean
    model?: Record<string, unknown>
  }>(),
  {
    layout: 'vertical',
    labelAlign: 'right',
    colon: true,
    requiredMark: true,
    model: undefined,
  }
)

const emits = defineEmits<{
  finish: [values: unknown]
  finishFailed: [errorInfo: unknown]
}>()

const formRef = shallowRef<{
  validate?: () => Promise<Record<string, unknown>>
  resetFields?: () => void
} | null>(null)

const internalModel = reactive<Record<string, unknown>>({})
const resolvedModel = computed(() => props.model ?? internalModel)

/** antd 已弃用 left/right,渲染时转换为 start/end */
const antdLabelAlign = computed(() =>
  props.labelAlign === 'left' ? 'start' : 'end'
)

provideWidgetFormModel(resolvedModel as Ref<Record<string, unknown>>)

useExposeWidgetMethods({
  validate: async () => {
    if (formRef.value?.validate) {
      return formRef.value.validate()
    }
    return { ...resolvedModel.value }
  },
  resetFields: () => {
    formRef.value?.resetFields?.()
    for (const key of Object.keys(resolvedModel.value)) {
      delete resolvedModel.value[key]
    }
  },
  setFieldsValue: (values) => {
    if (values && typeof values === 'object') {
      Object.assign(resolvedModel.value, values as Record<string, unknown>)
    }
  },
  getFieldsValue: () => ({ ...resolvedModel.value }),
})
</script>
