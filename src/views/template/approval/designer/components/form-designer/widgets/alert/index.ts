import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import AlertProps from './props.vue'
import AlertRender from './render.vue'

export const alertWidget: FormWidgetModule = {
  type: 'alert',
  label: '提示说明',
  icon: 'i-lucide:info',
  category: 'display',
  defaultSpan: 24,
  defaultProps: {
    alertType: 'info',
    content: '请如实填写以下审批信息，提交后将自动进入审批流程。',
    showIcon: true,
  },
  capabilities: {
    hasDataBinding: false,
    allowedInSubform: false,
  },
  render: markRaw(AlertRender),
  propsPanel: markRaw(AlertProps),
}
