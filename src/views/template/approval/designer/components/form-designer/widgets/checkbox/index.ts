import { markRaw } from 'vue'
import { DEFAULT_OPTIONS, normalizeOptions } from '../shared'
import type { FormWidgetModule } from '../types'
import CheckboxRender from './render.vue'

export const checkboxWidget: FormWidgetModule = {
  type: 'checkbox',
  label: '复选框组',
  icon: 'i-lucide:list-checks',
  category: 'field',
  defaultSpan: 24,
  defaultProps: { options: DEFAULT_OPTIONS },
  defaultValue: [],
  capabilities: {
    options: true,
    supportsDefaultValue: true,
    hasDataBinding: true,
    allowedInSubform: false,
  },
  render: markRaw(CheckboxRender),
  createSampleValue(node) {
    return normalizeOptions(node.componentProps.options)
      .slice(0, 2)
      .map((o) => o.value)
  },
}
