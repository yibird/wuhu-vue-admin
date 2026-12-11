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

const COLLISION_TYPE_POINTER = 2 as FormCollision['type']
const COLLISION_TYPE_PROXIMITY = 0 as FormCollision['type']

/** 节点间距吸附半径（略大于行间距 18px 的一半，避免鼠标滑过缝隙时落点闪烁） */
const NODE_GAP_SNAP_PX = 11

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
  if (!shape.containsPoint(pointer)) return null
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
    if (!shape.containsPoint(pointer)) return null
    const dist = Math.hypot(
      pointer.x - shape.center.x,
      pointer.y - shape.center.y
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
 * 创建表单节点卡片的指针 + 缝隙吸附碰撞检测器
 *
 * 精确命中优先级为 10 + depth * 20；落在相邻节点行/列间隙（<= 11px）时降级 1 级就近吸附，
 * 消除拖拽经过栅格间隙时的落点跳动。
 */
export function createNodeCollisionDetector(
  depth: number
): FormCollisionDetector {
  const exactPriority = 10 + depth * 20
  const snapPriority = exactPriority - 1
  return ({ droppable, dragOperation }) => {
    const pointer = dragOperation.position.current
    const shape = droppable.shape
    if (!pointer || !shape) return null

    if (shape.containsPoint(pointer)) {
      const dist = Math.hypot(
        pointer.x - shape.center.x,
        pointer.y - shape.center.y
      )
      return {
        id: droppable.id,
        priority: exactPriority,
        type: COLLISION_TYPE_POINTER,
        value: 1 / Math.max(1, dist),
      }
    }

    const rect = shape.boundingRectangle
    const clampedX = Math.max(rect.left, Math.min(pointer.x, rect.right))
    const clampedY = Math.max(rect.top, Math.min(pointer.y, rect.bottom))
    const dist = Math.hypot(pointer.x - clampedX, pointer.y - clampedY)
    if (dist <= NODE_GAP_SNAP_PX) {
      return {
        id: droppable.id,
        priority: snapPriority,
        type: COLLISION_TYPE_PROXIMITY,
        value: 1 / Math.max(0.5, dist),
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
  pointer: { x: number; y: number } | null | undefined,
  topLevelFields: readonly FormNodeSchema[],
  viewportEl: HTMLElement | null
): FormDropTarget | null {
  if (!target || !isFormDndDropData(target.data)) return null
  const data = target.data

  if (data.kind === 'container') {
    return { targetId: data.containerId, position: 'inside' }
  }

  if (data.kind === 'node') {
    const rect =
      target.shape?.boundingRectangle ?? target.element?.getBoundingClientRect()
    if (!rect || !pointer) {
      return { targetId: data.nodeId, position: 'after' }
    }
    const position = data.horizontal
      ? pointer.x < rect.left + rect.width / 2
        ? 'before'
        : 'after'
      : pointer.y < rect.top + rect.height / 2
        ? 'before'
        : 'after'
    return { targetId: data.nodeId, position }
  }

  // 根画布空白区域兜底：按指针所在的栅格行与行内位置解析插入点
  const rootTarget = resolveRootDropTarget(pointer, topLevelFields, viewportEl)
  return rootTarget ? { ...rootTarget, viaRoot: true } : null
}

/**
 * 解析画布空白区域（根 Droppable）的落点
 *
 * 24 栅格下同一行可能存在未被填满的空槽位，仅靠「首项之前 / 尾项之后」会把落点错误地
 * 固定到末尾（拖拽末尾节点时还会被判成拖到自身而静默失败）。此处按指针所在行选取锚点：
 * 落在行内最后一个节点的右半侧之后插，否则前插；不在任何行内时按最近的行决定前插或追加。
 */
function resolveRootDropTarget(
  pointer: { x: number; y: number } | null | undefined,
  topLevelFields: readonly FormNodeSchema[],
  viewportEl: HTMLElement | null
): FormDropTarget | null {
  if (topLevelFields.length === 0) {
    return { targetId: null, position: 'after' }
  }

  const lastNode = topLevelFields[topLevelFields.length - 1]
  if (!pointer || !viewportEl) {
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
    (item) => pointer.y >= item.rect.top && pointer.y <= item.rect.bottom
  )
  if (sameRow.length > 0) {
    let anchor: (typeof sameRow)[number] | null = null
    for (const item of sameRow) {
      if (pointer.x >= item.rect.left + item.rect.width / 2) anchor = item
    }
    return anchor
      ? { targetId: anchor.node.id, position: 'after' }
      : { targetId: sameRow[0].node.id, position: 'before' }
  }

  const nextRow = rows.find((item) => pointer.y < item.rect.top)
  return nextRow
    ? { targetId: nextRow.node.id, position: 'before' }
    : { targetId: rows[rows.length - 1].node.id, position: 'after' }
}
