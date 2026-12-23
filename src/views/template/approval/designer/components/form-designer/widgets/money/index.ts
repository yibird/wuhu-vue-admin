import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import MoneyProps from './props.vue'
import MoneyRender from './render.vue'

export const moneyWidget: FormWidgetModule = {
  type: 'money',
  label: '金额输入',
  icon: 'i-lucide:badge-japanese-yen',
  category: 'field',
  defaultSpan: 12,
  defaultProps: {
    placeholder: '请输入金额',
    currency: '¥',
    precision: 2,
    step: 100,
    showSummary: true,
  },
  capabilities: {
    placeholder: true,
    numeric: true,
    supportsDefaultValue: true,
    supportsFormula: true,
    hasDataBinding: true,
    allowedInSubform: true,
  },
  render: markRaw(MoneyRender),
  propsPanel: markRaw(MoneyProps),
  createSampleValue(node, rowIndex) {
    const min = node.validation?.min ?? 0
    const max = node.validation?.max ?? 999999
    return Math.min(max, Math.max(min, rowIndex === 0 ? 1280 : 640))
  },
}
