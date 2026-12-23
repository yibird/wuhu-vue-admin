import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import DividerProps from './props.vue'
import DividerRender from './render.vue'

export const dividerWidget: FormWidgetModule = {
  type: 'divider',
  label: '分割线',
  icon: 'i-lucide:minus',
  category: 'display',
  defaultSpan: 24,
  defaultProps: { dashed: false, orientation: 'left' },
  capabilities: {
    hasDataBinding: false,
    allowedInSubform: false,
  },
  render: markRaw(DividerRender),
  propsPanel: markRaw(DividerProps),
}
