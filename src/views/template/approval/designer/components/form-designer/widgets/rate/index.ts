import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import RateProps from './props.vue'
import RateRender from './render.vue'

export const rateWidget: FormWidgetModule = {
  type: 'rate',
  label: '评分',
  icon: 'i-lucide:star',
  category: 'field',
  defaultSpan: 12,
  defaultProps: { count: 5, allowHalf: true },
  defaultValue: 0,
  capabilities: {
    supportsDefaultValue: true,
    hasDataBinding: true,
    allowedInSubform: false,
  },
  render: markRaw(RateRender),
  propsPanel: markRaw(RateProps),
  createSampleValue(node) {
    return Math.min(Number(node.componentProps.count ?? 5), 4)
  },
}
