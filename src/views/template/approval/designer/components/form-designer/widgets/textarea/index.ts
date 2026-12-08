import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import TextareaProps from './props.vue'
import TextareaRender from './render.vue'

export const textareaWidget: FormWidgetModule = {
  type: 'textarea',
  label: '多行文本',
  icon: 'i-lucide:align-left',
  category: 'field',
  defaultSpan: 24,
  defaultProps: {
    placeholder: '请输入详细说明',
    allowClear: true,
    rows: 3,
    showCount: true,
  },
  capabilities: {
    placeholder: true,
    clearable: true,
    textLength: true,
    pattern: true,
    supportsDefaultValue: true,
    hasDataBinding: true,
    allowedInSubform: false,
  },
  render: markRaw(TextareaRender),
  propsPanel: markRaw(TextareaProps),
  createSampleValue(node) {
    const text =
      '本次审批用于项目推进与日常业务支持，相关预算明细与佐证材料已同步完善，请审阅。'
    return typeof node.validation?.maxLength === 'number'
      ? text.slice(0, node.validation.maxLength)
      : text
  },
}
