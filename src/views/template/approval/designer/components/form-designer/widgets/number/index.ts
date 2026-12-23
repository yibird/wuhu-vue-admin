import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import NumberProps from './props.vue'
import NumberRender from './render.vue'

export const numberWidget: FormWidgetModule = {
  type: 'number',
  label: '数字输入',
  icon: 'i-lucide:hash',
  category: 'field',
  defaultSpan: 12,
  defaultProps: { placeholder: '请输入数字', step: 1, precision: 0 },
  capabilities: {
    placeholder: true,
    numeric: true,
    supportsDefaultValue: true,
    supportsFormula: true,
    hasDataBinding: true,
    allowedInSubform: true,
  },
  render: markRaw(NumberRender),
  propsPanel: markRaw(NumberProps),
  createSampleValue(node, rowIndex) {
    const min = node.validation?.min ?? 1
    const max = node.validation?.max ?? 100
    return Math.min(max, Math.max(min, rowIndex === 0 ? 3 : 2))
  },
}
