import { markRaw } from 'vue'
import dayjs from 'dayjs'
import type { FormWidgetModule } from '../types'
import DateProps from './props.vue'
import DateRender from './render.vue'

export const dateWidget: FormWidgetModule = {
  type: 'date',
  label: '日期选择',
  icon: 'i-lucide:calendar',
  category: 'field',
  defaultSpan: 12,
  defaultProps: {
    placeholder: '请选择日期',
    allowClear: true,
    format: 'YYYY-MM-DD',
  },
  capabilities: {
    placeholder: true,
    clearable: true,
    hasDataBinding: true,
    allowedInSubform: true,
  },
  render: markRaw(DateRender),
  propsPanel: markRaw(DateProps),
  createSampleValue(node, rowIndex) {
    const fmt = String(node.componentProps.format || 'YYYY-MM-DD')
    return dayjs().add(rowIndex, 'day').format(fmt)
  },
}
