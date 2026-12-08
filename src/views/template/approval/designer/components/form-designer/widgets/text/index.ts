import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import TextProps from './props.vue'
import TextRender from './render.vue'

export const textWidget: FormWidgetModule = {
  type: 'text',
  label: '单行文本',
  icon: 'i-lucide:text-cursor-input',
  category: 'field',
  defaultSpan: 12,
  defaultProps: { placeholder: '请输入', allowClear: true, showCount: false },
  capabilities: {
    placeholder: true,
    clearable: true,
    textLength: true,
    pattern: true,
    supportsDefaultValue: true,
    hasDataBinding: true,
    allowedInSubform: true,
  },
  render: markRaw(TextRender),
  propsPanel: markRaw(TextProps),
  createSampleValue(node, rowIndex) {
    switch (node.validation?.preset) {
      case 'email':
        return 'zhangmin@company.com'
      case 'phone':
        return '13800138000'
      case 'url':
        return 'https://example.com/approval'
      case 'idcard':
        return '110101199003071234'
      case 'creditCode':
        return '91310000100000001A'
      default: {
        const base =
          rowIndex > 0 ? `${node.label} ${rowIndex + 1}` : `${node.label}示例`
        const minLen = node.validation?.minLength ?? 0
        const padded =
          base.length < minLen
            ? `${base}${'内容补充说明'.repeat(Math.ceil((minLen - base.length) / 6))}`
            : base
        return typeof node.validation?.maxLength === 'number'
          ? padded.slice(0, node.validation.maxLength)
          : padded
      }
    }
  },
}
