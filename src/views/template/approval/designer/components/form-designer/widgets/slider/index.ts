import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import SliderProps from './props.vue'
import SliderRender from './render.vue'

export const sliderWidget: FormWidgetModule = {
  type: 'slider',
  label: '滑块',
  icon: 'i-lucide:sliders-horizontal',
  category: 'field',
  defaultSpan: 12,
  defaultProps: { min: 0, max: 100, step: 5 },
  defaultValue: 0,
  capabilities: {
    numeric: true,
    supportsDefaultValue: true,
    hasDataBinding: true,
    allowedInSubform: false,
  },
  render: markRaw(SliderRender),
  propsPanel: markRaw(SliderProps),
  createSampleValue(node) {
    const min = Number(node.componentProps.min ?? 0)
    const max = Number(node.componentProps.max ?? 100)
    return Math.round((min + max) / 2)
  },
}
