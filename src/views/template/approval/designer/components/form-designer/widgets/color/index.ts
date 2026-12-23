import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import ColorRender from './render.vue'

export const colorWidget: FormWidgetModule = {
  type: 'color',
  label: '颜色选择',
  icon: 'i-lucide:palette',
  category: 'field',
  defaultSpan: 12,
  defaultProps: {},
  defaultValue: '#1677ff',
  capabilities: {
    supportsDefaultValue: true,
    hasDataBinding: true,
    allowedInSubform: false,
  },
  render: markRaw(ColorRender),
  createSampleValue: () => '#1677ff',
}
