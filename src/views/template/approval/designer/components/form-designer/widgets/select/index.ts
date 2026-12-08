import { markRaw } from 'vue'
import { DEFAULT_OPTIONS, normalizeOptions } from '../shared'
import type { FormWidgetModule } from '../types'
import SelectRender from './render.vue'

export const selectWidget: FormWidgetModule = {
  type: 'select',
  label: '下拉选择',
  icon: 'i-lucide:chevron-down-square',
  category: 'field',
  defaultSpan: 12,
  defaultProps: {
    placeholder: '请选择',
    allowClear: true,
    multiple: false,
    options: DEFAULT_OPTIONS,
  },
  capabilities: {
    placeholder: true,
    clearable: true,
    multiple: true,
    options: true,
    supportsDefaultValue: true,
    hasDataBinding: true,
    allowedInSubform: true,
  },
  render: markRaw(SelectRender),
  createSampleValue(node, rowIndex) {
    const opts = normalizeOptions(node.componentProps.options)
    const pick = opts[rowIndex % Math.max(1, opts.length)]?.value
    if (pick === undefined) return undefined
    return node.componentProps.multiple ? [pick] : pick
  },
}
