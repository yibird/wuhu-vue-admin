import assert from 'node:assert/strict'
import test from 'node:test'
import {
  TABLE_PLUS_TOOLBAR_ITEMS,
  resolveToolbarItems,
} from '@/components/table-plus/src/toolbar'
import type { TablePlusToolbarItem } from '@/components/table-plus/src/types'

test('未传入、true、空对象或未设置 includes 时默认展示全部工具栏项', () => {
  assert.deepEqual(resolveToolbarItems(), [...TABLE_PLUS_TOOLBAR_ITEMS])
  assert.deepEqual(resolveToolbarItems(true), [...TABLE_PLUS_TOOLBAR_ITEMS])
  assert.deepEqual(resolveToolbarItems({}), [...TABLE_PLUS_TOOLBAR_ITEMS])
  assert.deepEqual(resolveToolbarItems({ excludes: [] }), [
    ...TABLE_PLUS_TOOLBAR_ITEMS,
  ])
})

test('false、空数组或 includes 为空数组时不显示内置工具栏项', () => {
  assert.deepEqual(resolveToolbarItems(false), [])
  assert.deepEqual(resolveToolbarItems([]), [])
  assert.deepEqual(resolveToolbarItems({ includes: [] }), [])
})

test('未设置 includes 且设置 excludes 时，从全部项中剔除 excludes', () => {
  assert.deepEqual(
    resolveToolbarItems({ excludes: ['export', 'fullscreen'] }),
    ['setting', 'refresh', 'columnSetting', 'filter']
  )
})

test('传入数组或对象中设置 includes 时，按传入顺序渲染并去重', () => {
  assert.deepEqual(resolveToolbarItems(['filter', 'refresh', 'filter']), [
    'filter',
    'refresh',
  ])
  assert.deepEqual(
    resolveToolbarItems({ includes: ['export', 'columnSetting'] }),
    ['export', 'columnSetting']
  )
})

test('同时设置 includes 和 excludes 时，以 includes 为准', () => {
  assert.deepEqual(
    resolveToolbarItems({
      includes: ['refresh', 'export'],
      excludes: ['refresh', 'setting'],
    }),
    ['refresh', 'export']
  )
  assert.deepEqual(
    resolveToolbarItems({
      includes: [],
      excludes: ['export'],
    }),
    []
  )
})

test('运行时传入未知项时自动忽略', () => {
  assert.deepEqual(
    resolveToolbarItems([
      'refresh',
      'unknown' as TablePlusToolbarItem,
      'filter',
    ]),
    ['refresh', 'filter']
  )
})
