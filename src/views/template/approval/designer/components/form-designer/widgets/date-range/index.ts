import { markRaw } from 'vue'
import dayjs from 'dayjs'
import type { FormWidgetModule } from '../types'
import DateRangeProps from './props.vue'
import DateRangeRender from './render.vue'

export const dateRangeWidget: FormWidgetModule = {
  type: 'dateRange',
  label: '日期区间',
  icon: 'i-lucide:calendar-range',
  category: 'field',
  defaultSpan: 12,
  defaultProps: {
    placeholder: '开始日期 ~ 结束日期',
    allowClear: true,
    format: 'YYYY-MM-DD',
  },
  capabilities: {
    placeholder: true,
    clearable: true,
    hasDataBinding: true,
    allowedInSubform: false,
  },
  render: markRaw(DateRangeRender),
  propsPanel: markRaw(DateRangeProps),
  createSampleValue(node) {
    const fmt = String(node.componentProps.format || 'YYYY-MM-DD')
    return [dayjs().format(fmt), dayjs().add(3, 'day').format(fmt)]
  },
}
