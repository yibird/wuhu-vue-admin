import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import SectionDesign from './design.vue'
import SectionPreview from './preview.vue'
import SectionProps from './props.vue'

export const sectionWidget: FormWidgetModule = {
  type: 'section',
  label: '分组区块',
  icon: 'i-lucide:layout-panel-top',
  category: 'container',
  defaultSpan: 24,
  defaultProps: {
    collapsible: false,
    bordered: true,
    subtitle: '',
  },
  capabilities: {
    children: true,
    hasDataBinding: false,
    allowedInSubform: false,
  },
  designComponent: markRaw(SectionDesign),
  previewComponent: markRaw(SectionPreview),
  propsPanel: markRaw(SectionProps),
}
