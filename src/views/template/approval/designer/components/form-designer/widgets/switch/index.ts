import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import SwitchProps from './props.vue'
import SwitchRender from './render.vue'

export const switchWidget: FormWidgetModule = {
  type: 'switch',
  label: '开关',
  icon: 'i-lucide:toggle-right',
  category: 'field',
  defaultSpan: 12,
  defaultProps: { checkedChildren: '是', unCheckedChildren: '否' },
  defaultValue: false,
  capabilities: {
    supportsDefaultValue: true,
    hasDataBinding: true,
    allowedInSubform: true,
  },
  render: markRaw(SwitchRender),
  propsPanel: markRaw(SwitchProps),
  createSampleValue: () => true,
}
