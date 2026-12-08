import { markRaw } from 'vue'
import { DEFAULT_OPTIONS, normalizeOptions } from '../shared'
import type { FormWidgetModule } from '../types'
import RadioProps from './props.vue'
import RadioRender from './render.vue'

export const radioWidget: FormWidgetModule = {
  type: 'radio',
  label: '单选框组',
  icon: 'i-lucide:circle-dot',
  category: 'field',
  defaultSpan: 24,
  defaultProps: { options: DEFAULT_OPTIONS, optionStyle: 'default' },
  capabilities: {
    options: true,
    supportsDefaultValue: true,
    hasDataBinding: true,
    allowedInSubform: false,
  },
  render: markRaw(RadioRender),
  propsPanel: markRaw(RadioProps),
  createSampleValue(node) {
    return normalizeOptions(node.componentProps.options)[0]?.value
  },
}
