import type { TablePlusToolbar, TablePlusToolbarItem } from './types'

export const TABLE_PLUS_TOOLBAR_ITEMS = [
  'setting',
  'refresh',
  'columnSetting',
  'filter',
  'export',
  'fullscreen',
] as const

const TOOLBAR_ITEM_SET = new Set<string>(TABLE_PLUS_TOOLBAR_ITEMS)

function normalizeToolbarList(
  items: readonly TablePlusToolbarItem[]
): TablePlusToolbarItem[] {
  const seen = new Set<TablePlusToolbarItem>()
  const result: TablePlusToolbarItem[] = []
  for (const item of items) {
    if (!TOOLBAR_ITEM_SET.has(item) || seen.has(item)) continue
    seen.add(item)
    result.push(item)
  }
  return result
}

/**
 * 解析 TablePlus 工具栏展示项
 *
 * 规则：
 * 1. 未传、true、空对象或未设置 includes 时默认展示全部项；
 * 2. 未设置 includes 且设置了 excludes 时，从全部项中剔除 excludes；
 * 3. 传入数组或对象中设置了 includes 时，按传入顺序展示 includes；
 * 4. 同时设置 includes 与 excludes 时，以 includes 为准。
 */
export function resolveToolbarItems(
  toolbar?: TablePlusToolbar
): TablePlusToolbarItem[] {
  if (toolbar === false) return []
  if (toolbar === undefined || toolbar === true) {
    return [...TABLE_PLUS_TOOLBAR_ITEMS]
  }
  if (Array.isArray(toolbar)) {
    return normalizeToolbarList(toolbar)
  }

  if (toolbar.includes !== undefined) {
    return normalizeToolbarList(toolbar.includes)
  }

  if (toolbar.excludes?.length) {
    const excludeSet = new Set(toolbar.excludes)
    return TABLE_PLUS_TOOLBAR_ITEMS.filter((item) => !excludeSet.has(item))
  }

  return [...TABLE_PLUS_TOOLBAR_ITEMS]
}
