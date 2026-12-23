import { markRaw } from 'vue'
import dayjs from 'dayjs'
import type { FormWidgetModule } from '../types'
import DatetimeProps from './props.vue'
import DatetimeRender from './render.vue'

export const datetimeWidget: FormWidgetModule = {
  type: 'datetime',
  label: '日期时间',
  icon: 'i-lucide:calendar-clock',
  category: 'field',
  defaultSpan: 12,
  defaultProps: {
    placeholder: '请选择日期时间',
    allowClear: true,
    format: 'YYYY-MM-DD HH:mm',
  },
  capabilities: {
    placeholder: true,
    clearable: true,
    hasDataBinding: true,
    allowedInSubform: true,
  },
  render: markRaw(DatetimeRender),
  propsPanel: markRaw(DatetimeProps),
  createSampleValue(node, rowIndex) {
    const fmt = String(node.componentProps.format || 'YYYY-MM-DD HH:mm')
    return dayjs().add(rowIndex, 'hour').format(fmt)
  },
}
