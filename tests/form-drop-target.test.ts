import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveDropTargetFromDnd } from '@/views/template/approval/designer/components/form-designer/dnd'

globalThis.CSS ??= { escape: (value: string) => value } as unknown as typeof CSS

/**
 * 构造只提供 getBoundingClientRect 的画布视口替身，用于验证根兜底落点解析
 */
function createViewportStub(
  rows: readonly {
    id: string
    top: number
    bottom: number
    left: number
    width: number
  }[]
) {
  return {
    querySelector(selector: string) {
      const id = /data-node-id="([^"]+)"/.exec(selector)?.[1]
      const row = rows.find((item) => item.id === id)
      if (!row) return null
      return {
        getBoundingClientRect: () => ({
          top: row.top,
          bottom: row.bottom,
          left: row.left,
          right: row.left + row.width,
          width: row.width,
          height: row.bottom - row.top,
        }),
      }
    },
  } as unknown as HTMLElement
}

// 三行：a 与 c 只占左半栏（半宽 12 栅格），b 为整行
const ROWS = [
  { id: 'a', top: 0, bottom: 40, left: 0, width: 400 },
  { id: 'b', top: 58, bottom: 98, left: 0, width: 800 },
  { id: 'c', top: 116, bottom: 156, left: 0, width: 400 },
]
const FIELDS = ROWS.map((row) => ({ id: row.id }))
const ROOT_TARGET = { data: { kind: 'root' } } as never

test('根兜底落点：行内空半栏应插入到该行节点的后面，而不是追加到末尾', () => {
  const target = resolveDropTargetFromDnd(
    ROOT_TARGET,
    { x: 600, y: 20 },
    FIELDS,
    createViewportStub(ROWS)
  )
  assert.deepEqual(target, { targetId: 'a', position: 'after', viaRoot: true })
})

test('根兜底落点：命中节点左半侧时前插', () => {
  const target = resolveDropTargetFromDnd(
    ROOT_TARGET,
    { x: 100, y: 20 },
    FIELDS,
    createViewportStub(ROWS)
  )
  assert.deepEqual(target, { targetId: 'a', position: 'before', viaRoot: true })
})

test('根兜底落点：末行下方空白追加到末尾', () => {
  const target = resolveDropTargetFromDnd(
    ROOT_TARGET,
    { x: 600, y: 200 },
    FIELDS,
    createViewportStub(ROWS)
  )
  assert.deepEqual(target, { targetId: 'c', position: 'after', viaRoot: true })
})

test('根兜底落点：落在行间隙时插入到下一行首个节点之前', () => {
  const target = resolveDropTargetFromDnd(
    ROOT_TARGET,
    { x: 600, y: 50 },
    FIELDS,
    createViewportStub(ROWS)
  )
  assert.deepEqual(target, { targetId: 'b', position: 'before', viaRoot: true })
})

test('根兜底落点：空画布直接写入根节点', () => {
  const target = resolveDropTargetFromDnd(
    ROOT_TARGET,
    { x: 10, y: 10 },
    [],
    createViewportStub(ROWS)
  )
  assert.equal(target?.targetId, null)
  assert.equal(target?.position, 'after')
})
