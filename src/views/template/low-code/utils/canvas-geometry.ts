import type { LayoutMode } from '../core/schema/types'
import type { DropTarget, GuideLine, StageRect } from '../types'

export const NODE_ATTR = 'data-node-id'
export const CONTAINER_ATTR = 'data-drop-container'
export const UI_ATTR = 'data-canvas-ui'

export interface CandidateRect {
  id: string
  rect: StageRect
}

export function elementsAtPoint(
  clientX: number,
  clientY: number
): HTMLElement[] {
  return document.elementsFromPoint(clientX, clientY) as HTMLElement[]
}

/**
 * 命中指针下最深的设计节点元素（跳过画布浮层 UI 与被排除的子树）
 */
export function findNodeElementAt(
  clientX: number,
  clientY: number,
  excludeIds: Set<string> = new Set()
): HTMLElement | undefined {
  for (const element of elementsAtPoint(clientX, clientY)) {
    if (element.closest(`[${UI_ATTR}]`)) continue
    const nodeEl = element.closest(`[${NODE_ATTR}]`) as HTMLElement | null
    if (!nodeEl) continue
    const id = nodeEl.getAttribute(NODE_ATTR)
    if (!id || excludeIds.has(id)) continue
    return nodeEl
  }
  return undefined
}

/**
 * 命中指针下最深的可放置容器（跳过被拖拽节点及其子树）
 */
export function findDropContainerAt(
  clientX: number,
  clientY: number,
  excludeIds: Set<string> = new Set()
): HTMLElement | undefined {
  for (const element of elementsAtPoint(clientX, clientY)) {
    if (element.closest(`[${UI_ATTR}]`)) continue
    const container = element.closest(
      `[${CONTAINER_ATTR}]`
    ) as HTMLElement | null
    if (!container) continue
    const ownerId = container.getAttribute(CONTAINER_ATTR)
    if (ownerId && excludeIds.has(ownerId)) continue
    // 检查容器是否位于被排除子树内部
    let ancestor = container.parentElement?.closest(
      `[${NODE_ATTR}]`
    ) as HTMLElement | null
    let insideExcluded = false
    while (ancestor) {
      const ancId = ancestor.getAttribute(NODE_ATTR)
      if (ancId && excludeIds.has(ancId)) {
        insideExcluded = true
        break
      }
      ancestor = ancestor.parentElement?.closest(
        `[${NODE_ATTR}]`
      ) as HTMLElement | null
    }
    if (insideExcluded) continue
    return container
  }
  return undefined
}

/**
 * 将元素 DOMRect 转换为 stage 未缩放坐标系矩形
 */
export function toStageRect(
  element: HTMLElement,
  stage: HTMLElement,
  scale: number
): StageRect {
  const rect = element.getBoundingClientRect()
  const stageRect = stage.getBoundingClientRect()
  const safeScale = scale || 1
  return {
    x: (rect.left - stageRect.left) / safeScale,
    y: (rect.top - stageRect.top) / safeScale,
    width: rect.width / safeScale,
    height: rect.height / safeScale,
  }
}

export function pointToStage(
  clientX: number,
  clientY: number,
  stage: HTMLElement,
  scale: number
): { x: number; y: number } {
  const stageRect = stage.getBoundingClientRect()
  const safeScale = scale || 1
  return {
    x: (clientX - stageRect.left) / safeScale,
    y: (clientY - stageRect.top) / safeScale,
  }
}

/**
 * 根据逻辑直接子节点 DOM 元素列表计算精确插入索引
 * （彻底解决 Card / Form / FormItem 等组件内部包裹层导致 container.children 为空的问题）
 */
export function computeInsertIndex(
  childElements: HTMLElement[],
  clientX: number,
  clientY: number,
  layout: LayoutMode,
  direction: 'row' | 'column' = 'column'
): number {
  if (!childElements.length) return 0
  if (layout === 'free') return childElements.length

  if (layout === 'grid') {
    for (let i = 0; i < childElements.length; i += 1) {
      const rect = childElements[i].getBoundingClientRect()
      const midX = rect.left + rect.width / 2
      const midY = rect.top + rect.height / 2
      if (clientY < rect.top) return i
      if (clientY <= rect.bottom && clientX < midX) return i
      if (clientY < midY && clientX <= rect.right) return i
    }
    return childElements.length
  }

  const isRow = layout === 'flex' && direction === 'row'
  for (let i = 0; i < childElements.length; i += 1) {
    const rect = childElements[i].getBoundingClientRect()
    if (isRow) {
      if (clientX < rect.left + rect.width / 2) return i
    } else if (clientY < rect.top + rect.height / 2) {
      return i
    }
  }
  return childElements.length
}

/**
 * 构建目标容器高亮框与精确插入指示线（stage 坐标系）
 */
export function buildDropTarget(options: {
  container: HTMLElement
  containerId: string
  parentLabel: string
  childElements: HTMLElement[]
  index: number
  layout: LayoutMode
  direction: 'row' | 'column'
  stage: HTMLElement
  scale: number
  allowed: boolean
  reason?: string
}): DropTarget {
  const {
    container,
    containerId,
    parentLabel,
    childElements,
    index,
    layout,
    direction,
    stage,
    scale,
    allowed,
    reason,
  } = options

  const containerRect = toStageRect(container, stage, scale)
  const isRow = layout === 'flex' && direction === 'row'
  const inset = 6

  if (!childElements.length) {
    return {
      parentId: containerId,
      parentLabel,
      index: 0,
      layout,
      allowed,
      reason,
      containerRect,
      indicator: isRow
        ? {
            x: containerRect.x + Math.min(20, containerRect.width / 2),
            y: containerRect.y + inset,
            length: Math.max(containerRect.height - inset * 2, 24),
            direction: 'vertical',
          }
        : {
            x: containerRect.x + inset,
            y: containerRect.y + Math.min(24, containerRect.height / 2),
            length: Math.max(containerRect.width - inset * 2, 40),
            direction: 'horizontal',
          },
    }
  }

  const clamped = Math.max(0, Math.min(index, childElements.length))
  const isEnd = clamped >= childElements.length
  const targetEl = isEnd
    ? childElements[childElements.length - 1]
    : childElements[clamped]
  const targetRect = toStageRect(targetEl, stage, scale)

  if (isRow) {
    const x = isEnd ? targetRect.x + targetRect.width + 2 : targetRect.x - 2
    return {
      parentId: containerId,
      parentLabel,
      index: clamped,
      layout,
      allowed,
      reason,
      containerRect,
      indicator: {
        x,
        y: targetRect.y,
        length: Math.max(targetRect.height, 24),
        direction: 'vertical',
      },
    }
  }

  if (layout === 'grid') {
    const x = isEnd ? targetRect.x + targetRect.width + 3 : targetRect.x - 3
    return {
      parentId: containerId,
      parentLabel,
      index: clamped,
      layout,
      allowed,
      reason,
      containerRect,
      indicator: {
        x,
        y: targetRect.y,
        length: Math.max(targetRect.height, 24),
        direction: 'vertical',
      },
    }
  }

  // Block 或 Flex Column：精准定位到目标子节点上边或末尾子节点下边
  const y = isEnd ? targetRect.y + targetRect.height + 2 : targetRect.y - 2
  return {
    parentId: containerId,
    parentLabel,
    index: clamped,
    layout,
    allowed,
    reason,
    containerRect,
    indicator: {
      x: targetRect.x,
      y,
      length: Math.max(targetRect.width, 40),
      direction: 'horizontal',
    },
  }
}

export interface SnapResult {
  deltaX?: number
  deltaY?: number
  guides: GuideLine[]
}

/**
 * 自由布局边缘/中心对齐吸附与参考线计算
 */
export function computeSnapAlignment(
  moving: StageRect,
  targets: CandidateRect[],
  threshold = 6
): SnapResult {
  const movingX = [
    moving.x,
    moving.x + moving.width / 2,
    moving.x + moving.width,
  ]
  const movingY = [
    moving.y,
    moving.y + moving.height / 2,
    moving.y + moving.height,
  ]

  let bestX:
    | { delta: number; position: number; start: number; end: number }
    | undefined
  let bestY:
    | { delta: number; position: number; start: number; end: number }
    | undefined

  for (const target of targets) {
    const tX = [
      target.rect.x,
      target.rect.x + target.rect.width / 2,
      target.rect.x + target.rect.width,
    ]
    const tY = [
      target.rect.y,
      target.rect.y + target.rect.height / 2,
      target.rect.y + target.rect.height,
    ]

    for (const cx of tX) {
      for (const mx of movingX) {
        const delta = cx - mx
        if (Math.abs(delta) <= threshold) {
          if (!bestX || Math.abs(delta) < Math.abs(bestX.delta)) {
            bestX = {
              delta,
              position: cx,
              start: Math.min(moving.y, target.rect.y),
              end: Math.max(
                moving.y + moving.height,
                target.rect.y + target.rect.height
              ),
            }
          }
        }
      }
    }

    for (const cy of tY) {
      for (const my of movingY) {
        const delta = cy - my
        if (Math.abs(delta) <= threshold) {
          if (!bestY || Math.abs(delta) < Math.abs(bestY.delta)) {
            bestY = {
              delta,
              position: cy,
              start: Math.min(moving.x, target.rect.x),
              end: Math.max(
                moving.x + moving.width,
                target.rect.x + target.rect.width
              ),
            }
          }
        }
      }
    }
  }

  const guides: GuideLine[] = []
  if (bestX) {
    guides.push({
      id: `v-${Math.round(bestX.position)}`,
      orientation: 'vertical',
      position: bestX.position,
      start: bestX.start,
      end: bestX.end,
      type: 'edge',
    })
  }
  if (bestY) {
    guides.push({
      id: `h-${Math.round(bestY.position)}`,
      orientation: 'horizontal',
      position: bestY.position,
      start: bestY.start,
      end: bestY.end,
      type: 'edge',
    })
  }

  return {
    deltaX: bestX?.delta,
    deltaY: bestY?.delta,
    guides,
  }
}
