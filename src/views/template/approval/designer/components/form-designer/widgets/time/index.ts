import { markRaw } from 'vue'
import dayjs from 'dayjs'
import type { FormWidgetModule } from '../types'
import TimeProps from './props.vue'
import TimeRender from './render.vue'

export const timeWidget: FormWidgetModule = {
  type: 'time',
  label: '时间选择',
  icon: 'i-lucide:clock-3',
  category: 'field',
  defaultSpan: 12,
  defaultProps: {
    placeholder: '请选择时间',
    allowClear: true,
    format: 'HH:mm',
  },
  capabilities: {
    placeholder: true,
    clearable: true,
    hasDataBinding: true,
    allowedInSubform: true,
  },
  render: markRaw(TimeRender),
  propsPanel: markRaw(TimeProps),
  createSampleValue(node) {
    const fmt = String(node.componentProps.format || 'HH:mm')
    return dayjs().hour(9).minute(30).second(0).format(fmt)
  },
}
