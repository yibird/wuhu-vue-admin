import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import UserRender from './render.vue'

export const userWidget: FormWidgetModule = {
  type: 'user',
  label: '人员选择',
  icon: 'i-lucide:user-round',
  category: 'field',
  defaultSpan: 12,
  defaultProps: {
    placeholder: '请选择人员',
    allowClear: true,
    multiple: false,
  },
  capabilities: {
    placeholder: true,
    clearable: true,
    multiple: true,
    supportsDefaultValue: true,
    hasDataBinding: true,
    allowedInSubform: true,
  },
  render: markRaw(UserRender),
  createSampleValue(node) {
    return node.componentProps.multiple ? ['张敏', '李航'] : '张敏'
  },
}
