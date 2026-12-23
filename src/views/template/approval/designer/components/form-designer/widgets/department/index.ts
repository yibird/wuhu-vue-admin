import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import DepartmentRender from './render.vue'

export const departmentWidget: FormWidgetModule = {
  type: 'department',
  label: '部门选择',
  icon: 'i-lucide:building-2',
  category: 'field',
  defaultSpan: 12,
  defaultProps: {
    placeholder: '请选择部门',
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
  render: markRaw(DepartmentRender),
  createSampleValue(node) {
    return node.componentProps.multiple ? ['研发中心'] : '研发中心'
  },
}
