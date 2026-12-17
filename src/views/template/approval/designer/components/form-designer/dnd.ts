import {
  AutoScroller,
  Cursor,
  Feedback,
  PointerActivationConstraints,
  PointerSensor,
  PreventSelection,
} from '@dnd-kit/dom'
import type { Droppable, DroppableInput } from '@dnd-kit/dom'
import type { FormNodeSchema } from '@/components/approval-designer'
import type { PaletteItem } from './registry'
import type { FormDropTarget } from './useFormDesigner'

/**
 * 画布拖拽源的 dnd-kit 附加数据
 */
export type FormDndDragData =
  | {
      /**
       * @desc 来自左侧组件库面板的新增拖拽
       */
      kind: 'palette'
      /**
       * @desc 对应的组件库条目
       */
      item: PaletteItem
    }
  | {
      /**
       * @desc 画布内已有节点的排序/跨容器拖拽
       */
      kind: 'node'
      /**
       * @desc 被拖拽的表单节点
       */
      node: FormNodeSchema
      /**
       * @desc 节点所属父容器 ID（null 表示根画布顶层节点）
       */
      parentId: string | null
      /**
       * @desc 节点在当前视图下是否按水平轴参与多列排布
       */
      horizontal: boolean
    }

/**
 * 画布投放区域的 dnd-kit 附加数据
 */
export type FormDndDropData =
  | {
      /**
       * @desc 表单画布根节点容器
       */
      kind: 'root'
    }
  | {
      /**
       * @desc 分组区块或明细子表内部投放区
       */
      kind: 'container'
      /**
       * @desc 容器节点 ID
       */
      containerId: string
    }
  | {
      /**
       * @desc 单个表单节点卡片区域
       */
      kind: 'node'
      /**
       * @desc 目标节点 ID
       */
      nodeId: string
      /**
       * @desc 目标节点所属父容器 ID（null 表示根画布顶层节点）
       */
      parentId: string | null
      /**
       * @desc 是否按水平轴（左右）判定前后插槽
       */
      horizontal: boolean
    }

/**
 * 拖拽浮层（DragOverlay）展示状态
 */
export interface FormDragOverlayState {
  /**
   * @desc 拖拽源载荷
   */
  source: FormDndDragData
  /**
   * @desc 是否采用紧凑卡片模式（组件库条目、分组/子表或高卡片）
   */
  compact: boolean
  /**
   * @desc 非紧凑模式下的目标卡片宽度（px）
   */
  width: number
  /**
   * @desc 紧凑模式下将浮层对齐到光标中心的静态偏移 X（px）
   */
  offsetX: number
  /**
   * @desc 紧凑模式下将浮层对齐到光标中心的静态偏移 Y（px）
   */
  offsetY: number
}

type FormCollisionDetector = NonNullable<DroppableInput['collisionDetector']>
type FormCollision = NonNullable<ReturnType<FormCollisionDetector>>

/**
 * 拖拽二维坐标点
 */
export interface DragPoint {
  /**
   * @desc 横坐标（视口坐标系，px）
   */
  x: number
  /**
   * @desc 纵坐标（视口坐标系，px）
   */
  y: number
}

interface DragRect {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
}

/**
 * 拖拽落点解析所需的最小 DragOperation 结构（兼容实时状态与事件快照）
 */
export interface FormDragOperationLike {
  /**
   * @desc 当前拖拽源实例（包含自定义载荷与源 DOM 节点）
   */
  source?: {
    data?: unknown
    element?: Element | null
  } | null
  /**
   * @desc 拖拽起止指针坐标
   */
  position: {
    initial: DragPoint
    current: DragPoint
  }
  /**
   * @desc 拖拽浮层几何信息
   */
  shape: {
    current: {
      boundingRectangle: DragRect
    }
  } | null
}

/**
 * 由当前拖拽状态推导出的两类落点参考坐标
 */
export interface DragAnchorPoints {
  /**
   * @desc 夹紧到浮层卡片内部的基准光标点（避免从顶部悬浮工具栏手柄起拖时落点漂浮在卡片上方）
   */
  anchor: DragPoint
  /**
   * @desc 沿拖拽位移方向平滑推进到浮层前导边的探测点（用于同容器节点重排，消除点击偏左/偏右导致的拖距放大）
   */
  probe: DragPoint
  /**
   * @desc 拖拽源所属父容器 ID（非节点拖拽时为 null）
   */
  sourceParentId: string | null
  /**
   * @desc 本次拖拽是否具备有效的前导边探测点（组件库/紧凑胶囊浮层始终居中于光标，无需前导推进）
   */
  hasLeadProbe: boolean
}

const COLLISION_TYPE_POINTER = 2 as FormCollision['type']
const COLLISION_TYPE_PROXIMITY = 0 as FormCollision['type']

/** 节点间距吸附半径（略大于行间距 18px 的一半，避免鼠标滑过缝隙时落点闪烁） */
const NODE_GAP_SNAP_PX = 11

/** 超过该高度的节点卡片自动改用紧凑浮层居中跟随光标 */
const COMPACT_NODE_HEIGHT_PX = 180

/**
 * 判断画布节点拖拽是否使用紧凑浮层（容器节点或超高卡片）
 */
export function isCompactNodeDrag(
  node: FormNodeSchema,
  height: number | null | undefined
): boolean {
  return (
    node.type === 'section' ||
    node.type === 'subform' ||
    (height ?? 0) > COMPACT_NODE_HEIGHT_PX
  )
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max))
}

function distanceToRect(point: DragPoint, rect: DragRect): number {
  const clampedX = clamp(point.x, rect.left, rect.right)
  const clampedY = clamp(point.y, rect.top, rect.bottom)
  return Math.hypot(point.x - clampedX, point.y - clampedY)
}

/**
 * 解析当前非紧凑节点拖拽浮层在指定指针处的实时包围盒
 *
 * 紧凑浮层（组件库条目、分组/子表、超高卡片）已通过静态偏移居中到光标，返回 null 直接以指针为准；
 * 常规实景卡片保留了抓取点相对偏移，当 event.to 领先于 operation.position.current 一帧时同步平移包围盒。
 */
function resolveActiveDragCardRect(
  operation: FormDragOperationLike,
  pointer: DragPoint
): DragRect | null {
  const source = operation.source
  if (
    !source ||
    !isFormDndDragData(source.data) ||
    source.data.kind !== 'node'
  ) {
    return null
  }

  const sourceElRect = source.element?.getBoundingClientRect()
  const shapeRect = operation.shape?.current.boundingRectangle
  const referenceHeight =
    sourceElRect && sourceElRect.height > 0
      ? sourceElRect.height
      : shapeRect?.height
  if (isCompactNodeDrag(source.data.node, referenceHeight)) {
    return null
  }

  if (shapeRect && shapeRect.width > 0 && shapeRect.height > 0) {
    const shiftX = pointer.x - operation.position.current.x
    const shiftY = pointer.y - operation.position.current.y
    return {
      left: shapeRect.left + shiftX,
      right: shapeRect.right + shiftX,
      top: shapeRect.top + shiftY,
      bottom: shapeRect.bottom + shiftY,
      width: shapeRect.width,
      height: shapeRect.height,
    }
  }

  if (sourceElRect && sourceElRect.width > 0 && sourceElRect.height > 0) {
    const dx = pointer.x - operation.position.initial.x
    const dy = pointer.y - operation.position.initial.y
    return {
      left: sourceElRect.left + dx,
      right: sourceElRect.right + dx,
      top: sourceElRect.top + dy,
      bottom: sourceElRect.bottom + dy,
      width: sourceElRect.width,
      height: sourceElRect.height,
    }
  }

  return null
}

/**
 * 根据当前拖拽操作与指针位置计算基准锚点与前导探测点
 *
 * 实景节点卡片较宽（如 12 栅格约 400px），用户习惯按住左侧标签区向右拖拽：
 * 若仅以鼠标光标判断跨过目标中线，需要拖出卡片宽度的 130%~150%（浮层超出画布）才能换位。
 * 此处随位移量在半张卡片范围内将探测点从光标连续平滑推进到卡片前导边，并按位移方向分量加权，
 * 使任意抓取位置下拖过目标一半即可稳定换位，同时保持水平拖拽不串行、跨容器始终精确跟随光标。
 */
export function resolveDragAnchorPoints(
  operation: FormDragOperationLike | null | undefined,
  pointer: DragPoint
): DragAnchorPoints {
  const sourceData = operation?.source?.data
  const sourceNodeData =
    isFormDndDragData(sourceData) && sourceData.kind === 'node'
      ? sourceData
      : null

  if (!operation || !sourceNodeData) {
    return {
      anchor: pointer,
      probe: pointer,
      sourceParentId: null,
      hasLeadProbe: false,
    }
  }

  const cardRect = resolveActiveDragCardRect(operation, pointer)
  if (!cardRect) {
    return {
      anchor: pointer,
      probe: pointer,
      sourceParentId: sourceNodeData.parentId,
      hasLeadProbe: false,
    }
  }

  const insetX = Math.min(8, cardRect.width / 4)
  const insetY = Math.min(8, cardRect.height / 4)
  const anchor: DragPoint = {
    x: clamp(pointer.x, cardRect.left + insetX, cardRect.right - insetX),
    y: clamp(pointer.y, cardRect.top + insetY, cardRect.bottom - insetY),
  }

  const dx = pointer.x - operation.position.initial.x
  const dy = pointer.y - operation.position.initial.y
  const distSq = dx * dx + dy * dy
  if (distSq === 0) {
    return {
      anchor,
      probe: anchor,
      sourceParentId: sourceNodeData.parentId,
      hasLeadProbe: false,
    }
  }

  const horizontalWeight = sourceNodeData.horizontal ? (dx * dx) / distSq : 0
  const verticalWeight = sourceNodeData.horizontal ? (dy * dy) / distSq : 1

  const progressX =
    Math.min(1, Math.abs(dx) / Math.max(1, cardRect.width / 2)) *
    horizontalWeight
  const progressY =
    Math.min(1, Math.abs(dy) / Math.max(1, cardRect.height / 2)) *
    verticalWeight

  const leadX =
    dx > 0
      ? Math.max(0, cardRect.right - anchor.x) * progressX
      : dx < 0
        ? Math.min(0, cardRect.left - anchor.x) * progressX
        : 0
  const leadY =
    dy > 0
      ? Math.max(0, cardRect.bottom - anchor.y) * progressY
      : dy < 0
        ? Math.min(0, cardRect.top - anchor.y) * progressY
        : 0

  return {
    anchor,
    probe: {
      x: anchor.x + leadX,
      y: anchor.y + leadY,
    },
    sourceParentId: sourceNodeData.parentId,
    hasLeadProbe: leadX !== 0 || leadY !== 0,
  }
}

/** 不触发拖拽的设计器内部交互元素选择器 */
const NON_DRAG_INTERACTIVE_SELECTOR =
  '.node-action-btn, [data-span-resizer], [data-inline-editor], [data-quick-action]'

/**
 * 表单设计器专用 PointerSensor：5px 移动阈值区分点击与拖拽，并排除工具按钮/调宽手柄/行内编辑框
 */
export const FORM_DND_SENSORS = [
  PointerSensor.configure({
    activationConstraints: [
      new PointerActivationConstraints.Distance({ value: 5 }),
    ],
    preventActivation(event) {
      const target = event.target
      if (!(target instanceof Element)) return false
      return Boolean(target.closest(NON_DRAG_INTERACTIVE_SELECTOR))
    },
  }),
]

/**
 * 表单设计器专用插件组合：仅在白色表单区纵向自动滚动，搭配全局抓手光标、顶层 DragOverlay 与禁选文本
 */
export const FORM_DND_PLUGINS = [
  AutoScroller.configure({
    acceleration: 18,
    threshold: { x: 0, y: 0.16 },
  }),
  Cursor,
  Feedback,
  PreventSelection,
]

/**
 * 根画布兜底投放区碰撞检测（优先级 0，仅在指针落入白色画布且未命中任何节点/子容器时生效）
 */
export const rootCollisionDetector: FormCollisionDetector = ({
  droppable,
  dragOperation,
}) => {
  const pointer = dragOperation.position.current
  const shape = droppable.shape
  if (!pointer || !shape) return null
  const { anchor } = resolveDragAnchorPoints(dragOperation, pointer)
  if (!shape.containsPoint(anchor)) return null
  return {
    id: droppable.id,
    priority: 0,
    type: COLLISION_TYPE_POINTER,
    value: 1,
  }
}

/**
 * 创建容器内部投放区（分组区块 / 明细子表）的指针碰撞检测器
 *
 * 优先级按嵌套深度递增（20 + depth * 20），高于自身卡片（10 + depth * 20），
 * 低于其内部子节点（30 + depth * 20），确保拖入容器空白/底部区域时准确判定为 inside。
 */
export function createContainerCollisionDetector(
  depth: number
): FormCollisionDetector {
  const priority = 20 + depth * 20
  return ({ droppable, dragOperation }) => {
    const pointer = dragOperation.position.current
    const shape = droppable.shape
    if (!pointer || !shape) return null
    const { anchor } = resolveDragAnchorPoints(dragOperation, pointer)
    if (!shape.containsPoint(anchor)) return null
    const dist = Math.hypot(
      anchor.x - shape.center.x,
      anchor.y - shape.center.y
    )
    return {
      id: droppable.id,
      priority,
      type: COLLISION_TYPE_POINTER,
      value: 1 / Math.max(1, dist),
    }
  }
}

/**
 * 创建表单节点卡片的指针 + 前导边 + 缝隙吸附碰撞检测器
 *
 * 同父容器内排序优先按浮层前导探测点命中（10 + depth * 20），再回退到光标基准点（9 + depth * 20）
 * 与相邻缝隙吸附（<= 11px），保证拖过目标一半即触发换位且拖过末项边缘时仍保持稳定落点。
 */
export function createNodeCollisionDetector(
  depth: number
): FormCollisionDetector {
  const probeExactPriority = 10 + depth * 20
  const anchorExactPriority = probeExactPriority - 1
  const probeSnapPriority = probeExactPriority - 2
  const anchorSnapPriority = probeExactPriority - 3

  return ({ droppable, dragOperation }) => {
    const pointer = dragOperation.position.current
    const shape = droppable.shape
    if (!pointer || !shape) return null

    const { anchor, probe, sourceParentId, hasLeadProbe } =
      resolveDragAnchorPoints(dragOperation, pointer)
    const sameParent =
      hasLeadProbe &&
      isFormDndDropData(droppable.data) &&
      droppable.data.kind === 'node' &&
      droppable.data.parentId === sourceParentId

    if (sameParent && shape.containsPoint(probe)) {
      const dist = Math.hypot(
        probe.x - shape.center.x,
        probe.y - shape.center.y
      )
      return {
        id: droppable.id,
        priority: probeExactPriority,
        type: COLLISION_TYPE_POINTER,
        value: 1 / Math.max(1, dist),
      }
    }

    if (shape.containsPoint(anchor)) {
      const dist = Math.hypot(
        anchor.x - shape.center.x,
        anchor.y - shape.center.y
      )
      return {
        id: droppable.id,
        priority: anchorExactPriority,
        type: COLLISION_TYPE_POINTER,
        value: 1 / Math.max(1, dist),
      }
    }

    const rect = shape.boundingRectangle
    if (sameParent) {
      const probeDist = distanceToRect(probe, rect)
      if (probeDist <= NODE_GAP_SNAP_PX) {
        return {
          id: droppable.id,
          priority: probeSnapPriority,
          type: COLLISION_TYPE_PROXIMITY,
          value: 1 / Math.max(0.5, probeDist),
        }
      }
    }

    const anchorDist = distanceToRect(anchor, rect)
    if (anchorDist <= NODE_GAP_SNAP_PX) {
      return {
        id: droppable.id,
        priority: anchorSnapPriority,
        type: COLLISION_TYPE_PROXIMITY,
        value: 1 / Math.max(0.5, anchorDist),
      }
    }

    return null
  }
}

/**
 * 判断对象是否为表单设计器拖拽源数据
 */
export function isFormDndDragData(value: unknown): value is FormDndDragData {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return record.kind === 'palette' || record.kind === 'node'
}

/**
 * 判断对象是否为表单设计器投放目标数据
 */
export function isFormDndDropData(value: unknown): value is FormDndDropData {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    record.kind === 'root' ||
    record.kind === 'container' ||
    record.kind === 'node'
  )
}

/**
 * 将 dnd-kit 命中的目标 Droppable 与当前指针坐标解析为表单树的语义落点（before / after / inside）
 */
export function resolveDropTargetFromDnd(
  target: Droppable | null | undefined,
  pointer: DragPoint | null | undefined,
  topLevelFields: readonly FormNodeSchema[],
  viewportEl: HTMLElement | null,
  operation?: FormDragOperationLike | null
): FormDropTarget | null {
  if (!target || !isFormDndDropData(target.data)) return null
  const data = target.data

  if (data.kind === 'container') {
    return { targetId: data.containerId, position: 'inside' }
  }

  const points =
    pointer && operation ? resolveDragAnchorPoints(operation, pointer) : null

  if (data.kind === 'node') {
    const rect =
      target.shape?.boundingRectangle ?? target.element?.getBoundingClientRect()
    const effectivePoint = points
      ? points.hasLeadProbe && data.parentId === points.sourceParentId
        ? points.probe
        : points.anchor
      : pointer
    if (!rect || !effectivePoint) {
      return { targetId: data.nodeId, position: 'after' }
    }
    const position = data.horizontal
      ? effectivePoint.x < rect.left + rect.width / 2
        ? 'before'
        : 'after'
      : effectivePoint.y < rect.top + rect.height / 2
        ? 'before'
        : 'after'
    return { targetId: data.nodeId, position }
  }

  // 根画布空白区域兜底：行归属以基准光标 Y 为准（避免纵向导前越过当前行空半栏），行内横向位置优先采用前导探测点
  const rootAnchor = points?.anchor ?? pointer
  const rootProbe = points
    ? points.hasLeadProbe && points.sourceParentId === null
      ? points.probe
      : points.anchor
    : pointer
  const rootTarget = resolveRootDropTarget(
    rootAnchor,
    rootProbe,
    topLevelFields,
    viewportEl
  )
  return rootTarget ? { ...rootTarget, viaRoot: true } : null
}

/**
 * 解析画布空白区域（根 Droppable）的落点
 *
 * 24 栅格下同一行可能存在未被填满的空槽位，仅靠「首项之前 / 尾项之后」会把落点错误地
 * 固定到末尾（拖拽末尾节点时还会被判成拖到自身而静默失败）。此处按基准纵坐标锁定所在行、
 * 再按前导横坐标选取行内锚点：落在节点右半侧之后插，否则前插；不在任何行内时按最近的行决定前插或追加。
 */
function resolveRootDropTarget(
  anchor: DragPoint | null | undefined,
  probe: DragPoint | null | undefined,
  topLevelFields: readonly FormNodeSchema[],
  viewportEl: HTMLElement | null
): FormDropTarget | null {
  if (topLevelFields.length === 0) {
    return { targetId: null, position: 'after' }
  }

  const lastNode = topLevelFields[topLevelFields.length - 1]
  if (!anchor || !probe || !viewportEl) {
    return { targetId: lastNode.id, position: 'after' }
  }

  const rows: { node: FormNodeSchema; rect: DOMRect }[] = []
  for (const node of topLevelFields) {
    const el = viewportEl.querySelector<HTMLElement>(
      `[data-node-id="${CSS.escape(node.id)}"]`
    )
    const rect = el?.getBoundingClientRect()
    if (rect && rect.height > 0) {
      rows.push({ node, rect })
    }
  }
  if (rows.length === 0) {
    return { targetId: lastNode.id, position: 'after' }
  }

  const sameRow = rows.filter(
    (item) => anchor.y >= item.rect.top && anchor.y <= item.rect.bottom
  )
  if (sameRow.length > 0) {
    let matched: (typeof sameRow)[number] | null = null
    for (const item of sameRow) {
      if (probe.x >= item.rect.left + item.rect.width / 2) matched = item
    }
    return matched
      ? { targetId: matched.node.id, position: 'after' }
      : { targetId: sameRow[0].node.id, position: 'before' }
  }

  const nextRow = rows.find((item) => probe.y < item.rect.top)
  return nextRow
    ? { targetId: nextRow.node.id, position: 'before' }
    : { targetId: rows[rows.length - 1].node.id, position: 'after' }
}
