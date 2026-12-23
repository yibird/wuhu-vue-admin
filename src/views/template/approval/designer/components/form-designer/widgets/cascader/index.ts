import { markRaw } from 'vue'
import { buildCascaderTree, normalizeOptions } from '../shared'
import type { CascaderTreeNode } from '../shared'
import type { FormWidgetModule } from '../types'
import CascaderRender from './render.vue'

export const cascaderWidget: FormWidgetModule = {
  type: 'cascader',
  label: '级联选择',
  icon: 'i-lucide:git-branch',
  category: 'field',
  defaultSpan: 12,
  defaultProps: {
    placeholder: '请选择级联项',
    allowClear: true,
    multiple: false,
    options: [
      { label: '华东区 / 上海', value: 'east/shanghai' },
      { label: '华东区 / 杭州', value: 'east/hangzhou' },
      { label: '华北区 / 北京', value: 'north/beijing' },
    ],
  },
  capabilities: {
    placeholder: true,
    clearable: true,
    multiple: true,
    options: true,
    optionsHint: '多级路径用 / 分隔，例如：华东区 / 上海 = east/shanghai',
    hasDataBinding: true,
    allowedInSubform: false,
  },
  render: markRaw(CascaderRender),
  createSampleValue(node) {
    const tree = buildCascaderTree(
      normalizeOptions(node.componentProps.options)
    )
    const path: string[] = []
    let cursor: CascaderTreeNode | undefined = tree[0]
    while (cursor) {
      path.push(cursor.value)
      cursor = cursor.children?.[0]
    }
    if (path.length === 0) return undefined
    return node.componentProps.multiple ? [path] : path
  },
}
