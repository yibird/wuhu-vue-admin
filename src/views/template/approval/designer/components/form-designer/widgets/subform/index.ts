import { markRaw } from 'vue'
import type { FormNodeSchema } from '@/components/approval-designer'
import { createFormNodeId } from '../shared'
import type { FormWidgetModule } from '../types'
import SubformDesign from './design.vue'
import SubformPreview from './preview.vue'
import SubformProps from './props.vue'

/**
 * 创建明细子表默认列
 */
export function createDefaultSubformColumns(): FormNodeSchema[] {
  return [
    {
      id: createFormNodeId('col'),
      name: 'itemName',
      type: 'text',
      label: '项目名称',
      layout: { span: 12 },
      componentProps: { placeholder: '请输入名称', allowClear: true },
      validation: { required: true },
    },
    {
      id: createFormNodeId('col'),
      name: 'itemAmount',
      type: 'money',
      label: '金额',
      layout: { span: 12 },
      componentProps: {
        placeholder: '0.00',
        currency: '¥',
        precision: 2,
        showSummary: true,
      },
      validation: { required: true, min: 0 },
    },
  ]
}

export const subformWidget: FormWidgetModule = {
  type: 'subform',
  label: '明细子表',
  icon: 'i-lucide:table-2',
  category: 'container',
  defaultSpan: 24,
  defaultProps: {
    addText: '新增一行',
    maxRows: 50,
    showSummary: true,
  },
  capabilities: {
    children: true,
    hasDataBinding: true,
    allowedInSubform: false,
  },
  designComponent: markRaw(SubformDesign),
  previewComponent: markRaw(SubformPreview),
  propsPanel: markRaw(SubformProps),
}
