import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createNodeCollisionDetector,
  resolveDragAnchorPoints,
  resolveDropTargetFromDnd,
} from '@/views/template/approval/designer/components/form-designer/dnd'
import type { FormDragOperationLike } from '@/views/template/approval/designer/components/form-designer/dnd'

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

interface BoxRect {
  left: number
  top: number
  width: number
  height: number
}

function createShapeStub(rect: BoxRect) {
  const right = rect.left + rect.width
  const bottom = rect.top + rect.height
  return {
    boundingRectangle: {
      left: rect.left,
      right,
      top: rect.top,
      bottom,
      width: rect.width,
      height: rect.height,
    },
    center: {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    },
    containsPoint(point: { x: number; y: number }) {
      return (
        point.x >= rect.left &&
        point.x <= right &&
        point.y >= rect.top &&
        point.y <= bottom
      )
    },
  }
}

function createNodeDroppableStub(
  nodeId: string,
  rect: BoxRect,
  options: { parentId?: string | null; horizontal?: boolean } = {}
) {
  return {
    id: `drop-node:${nodeId}`,
    data: {
      kind: 'node' as const,
      nodeId,
      parentId: options.parentId ?? null,
      horizontal: options.horizontal ?? true,
    },
    shape: createShapeStub(rect),
  } as never
}

function createNodeDragOperation(params: {
  nodeId: string
  nodeType?: string
  parentId?: string | null
  horizontal?: boolean
  initialRect: BoxRect
  initialPointer: { x: number; y: number }
  currentPointer: { x: number; y: number }
}): FormDragOperationLike {
  const dx = params.currentPointer.x - params.initialPointer.x
  const dy = params.currentPointer.y - params.initialPointer.y
  const shiftedRect: BoxRect = {
    left: params.initialRect.left + dx,
    top: params.initialRect.top + dy,
    width: params.initialRect.width,
    height: params.initialRect.height,
  }
  return {
    source: {
      data: {
        kind: 'node',
        node: { id: params.nodeId, type: params.nodeType ?? 'money' },
        parentId: params.parentId ?? null,
        horizontal: params.horizontal ?? true,
      },
      element: {
        getBoundingClientRect: () => ({
          ...params.initialRect,
          right: params.initialRect.left + params.initialRect.width,
          bottom: params.initialRect.top + params.initialRect.height,
        }),
      } as unknown as Element,
    },
    position: {
      initial: params.initialPointer,
      current: params.currentPointer,
    },
    shape: {
      current: createShapeStub(shiftedRect),
    },
  }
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

test('同行横向拖拽：按住左侧标签向右拖过右邻卡片一半即换到其后，无需拖出画布', () => {
  const detector = createNodeCollisionDetector(0)
  const amountRect: BoxRect = { left: 0, top: 0, width: 420, height: 56 }
  const applicantRect: BoxRect = { left: 420, top: 0, width: 420, height: 56 }
  const applicantDroppable = createNodeDroppableStub('applicant', applicantRect)

  // 按住「金额」左侧标签 (x=80)，仅微移 +150px（未过半）仍留在原位
  const beforeHalfOp = createNodeDragOperation({
    nodeId: 'amount',
    initialRect: amountRect,
    initialPointer: { x: 80, y: 28 },
    currentPointer: { x: 230, y: 28 },
  })
  assert.notEqual(
    detector({
      droppable: applicantDroppable,
      dragOperation: beforeHalfOp as never,
    }),
    null
  )
  assert.deepEqual(
    resolveDropTargetFromDnd(
      applicantDroppable,
      beforeHalfOp.position.current,
      [],
      null,
      beforeHalfOp
    ),
    { targetId: 'applicant', position: 'before' }
  )

  // 向右拖移 +215px（浮层刚过右邻卡片中线），即便光标仍在原卡片内也立即命中并切换为 after
  const pastHalfOp = createNodeDragOperation({
    nodeId: 'amount',
    initialRect: amountRect,
    initialPointer: { x: 80, y: 28 },
    currentPointer: { x: 295, y: 28 },
  })
  assert.notEqual(
    detector({
      droppable: applicantDroppable,
      dragOperation: pastHalfOp as never,
    }),
    null
  )
  assert.deepEqual(
    resolveDropTargetFromDnd(
      applicantDroppable,
      pastHalfOp.position.current,
      [],
      null,
      pastHalfOp
    ),
    { targetId: 'applicant', position: 'after' }
  )

  // 继续拖到浮层前导边超出目标右边界（dx=+540，光标仍在目标内）时仍稳定保持 after
  const farRightOp = createNodeDragOperation({
    nodeId: 'amount',
    initialRect: amountRect,
    initialPointer: { x: 80, y: 28 },
    currentPointer: { x: 620, y: 28 },
  })
  assert.notEqual(
    detector({
      droppable: applicantDroppable,
      dragOperation: farRightOp as never,
    }),
    null
  )
  assert.deepEqual(
    resolveDropTargetFromDnd(
      applicantDroppable,
      farRightOp.position.current,
      [],
      null,
      farRightOp
    ),
    { targetId: 'applicant', position: 'after' }
  )
})

test('同行横向拖拽：从右侧按住向左拖过左邻卡片一半即换到其前（左右对称）', () => {
  const detector = createNodeCollisionDetector(0)
  const amountRect: BoxRect = { left: 0, top: 0, width: 420, height: 56 }
  const applicantRect: BoxRect = { left: 420, top: 0, width: 420, height: 56 }
  const amountDroppable = createNodeDroppableStub('amount', amountRect)

  const op = createNodeDragOperation({
    nodeId: 'applicant',
    initialRect: applicantRect,
    initialPointer: { x: 760, y: 28 },
    currentPointer: { x: 545, y: 28 }, // dx = -215
  })
  assert.notEqual(
    detector({ droppable: amountDroppable, dragOperation: op as never }),
    null
  )
  assert.deepEqual(
    resolveDropTargetFromDnd(
      amountDroppable,
      op.position.current,
      [],
      null,
      op
    ),
    { targetId: 'amount', position: 'before' }
  )
})

test('同行三列拖拽：从左侧连续向右拖拽可在不离开画布内顺滑跨越二、三列', () => {
  const detector = createNodeCollisionDetector(0)
  const rectA: BoxRect = { left: 0, top: 0, width: 280, height: 56 }
  const rectB: BoxRect = { left: 280, top: 0, width: 280, height: 56 }
  const rectC: BoxRect = { left: 560, top: 0, width: 280, height: 56 }
  const dropB = createNodeDroppableStub('b', rectB)
  const dropC = createNodeDroppableStub('c', rectC)

  // dx = +430：浮层右边界 710 已过 C 中线 (700)，即便光标 (480) 仍在 B 内也应优先命中 C 并判定 after
  const overCOp = createNodeDragOperation({
    nodeId: 'a',
    initialRect: rectA,
    initialPointer: { x: 50, y: 28 },
    currentPointer: { x: 480, y: 28 },
  })
  const colB = detector({ droppable: dropB, dragOperation: overCOp as never })
  const colC = detector({ droppable: dropC, dragOperation: overCOp as never })
  assert.ok(colC && colB && colC.priority > colB.priority)
  assert.deepEqual(
    resolveDropTargetFromDnd(
      dropC,
      overCOp.position.current,
      [],
      null,
      overCOp
    ),
    { targetId: 'c', position: 'after' }
  )
})

test('横向拖拽伴随轻微手部上下偏移时，前导探测点保持在当前行内不误串到下一行', () => {
  const amountRect: BoxRect = { left: 0, top: 0, width: 420, height: 56 }
  const op = createNodeDragOperation({
    nodeId: 'amount',
    initialRect: amountRect,
    initialPointer: { x: 80, y: 28 },
    currentPointer: { x: 330, y: 50 }, // dx=+250, dy=+22（光标仍在第一行内）
  })
  const { probe } = resolveDragAnchorPoints(op, op.position.current)
  assert.ok(probe.y <= 56, `预期 probe.y <= 56，实际为 ${probe.y}`)
  assert.ok(probe.x > 630, `预期 probe.x > 630，实际为 ${probe.x}`)
})

test('整行卡片（span=24）向下拖到多列行时，X 轴保持精确跟随光标不偏移到中线', () => {
  const fullRect: BoxRect = { left: 0, top: 0, width: 840, height: 56 }
  const op = createNodeDragOperation({
    nodeId: 'full',
    horizontal: false,
    initialRect: fullRect,
    initialPointer: { x: 80, y: 28 },
    currentPointer: { x: 80, y: 102 },
  })
  const { probe } = resolveDragAnchorPoints(op, op.position.current)
  assert.equal(probe.x, 80)
})

test('从卡片顶部悬浮工具栏手柄起拖水平移动时，基准纵坐标夹紧回卡片行内可正常命中右邻', () => {
  const detector = createNodeCollisionDetector(0)
  const amountRect: BoxRect = { left: 0, top: 42, width: 420, height: 56 }
  const applicantRect: BoxRect = { left: 420, top: 42, width: 420, height: 56 }
  const applicantDroppable = createNodeDroppableStub('applicant', applicantRect)

  // 工具栏拖拽手柄位于卡片上方约 21px (y=21)
  const op = createNodeDragOperation({
    nodeId: 'amount',
    initialRect: amountRect,
    initialPointer: { x: 280, y: 21 },
    currentPointer: { x: 500, y: 21 }, // 水平右移 +220px
  })
  assert.notEqual(
    detector({ droppable: applicantDroppable, dragOperation: op as never }),
    null
  )
  assert.deepEqual(
    resolveDropTargetFromDnd(
      applicantDroppable,
      op.position.current,
      [],
      null,
      op
    ),
    { targetId: 'applicant', position: 'after' }
  )
})

test('跨容器隔离：前导边探测仅作用于同父容器兄弟，不越界误吸相邻分组内的子节点', () => {
  const depth1Detector = createNodeCollisionDetector(1)
  const amountRect: BoxRect = { left: 0, top: 0, width: 420, height: 56 }
  const nestedChildRect: BoxRect = { left: 430, top: 0, width: 380, height: 56 }
  const nestedChildDroppable = createNodeDroppableStub(
    'child-1',
    nestedChildRect,
    { parentId: 'section-1' }
  )

  // 光标仍在左侧 (x=295) 未进入分组，只有前导边探到右侧分组子节点
  const op = createNodeDragOperation({
    nodeId: 'amount',
    parentId: null,
    initialRect: amountRect,
    initialPointer: { x: 80, y: 28 },
    currentPointer: { x: 295, y: 28 },
  })
  assert.equal(
    depth1Detector({
      droppable: nestedChildDroppable,
      dragOperation: op as never,
    }),
    null
  )
})

test('紧凑浮层（分组容器）拖拽始终居中跟随光标，不启用卡片前导边偏移', () => {
  const sectionRect: BoxRect = { left: 0, top: 0, width: 840, height: 260 }
  const op = createNodeDragOperation({
    nodeId: 'sec-1',
    nodeType: 'section',
    horizontal: false,
    initialRect: sectionRect,
    initialPointer: { x: 120, y: 20 },
    currentPointer: { x: 120, y: 220 },
  })
  const points = resolveDragAnchorPoints(op, op.position.current)
  assert.equal(points.hasLeadProbe, false)
  assert.deepEqual(points.probe, { x: 120, y: 220 })
})

test('根兜底落点：整行卡片拖到首行右侧空半栏时，纵向导前不应把落点误判到首行之前', () => {
  const row2: BoxRect = { left: 0, top: 58, width: 800, height: 40 }
  const op = createNodeDragOperation({
    nodeId: 'b',
    horizontal: false,
    initialRect: row2,
    initialPointer: { x: 600, y: 78 },
    currentPointer: { x: 600, y: 18 }, // 光标在首行右侧空半栏内，浮层顶边已到 y=-2
  })
  const target = resolveDropTargetFromDnd(
    ROOT_TARGET,
    op.position.current,
    FIELDS,
    createViewportStub(ROWS),
    op
  )
  assert.deepEqual(target, { targetId: 'a', position: 'after', viaRoot: true })
})
