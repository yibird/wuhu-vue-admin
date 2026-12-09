import { shallowRef } from 'vue'
import type { Ref } from 'vue'

import { ROOT_ID, componentRegistry, getLayout, mergeStyle } from '../core'
import type { LayoutMode, StyleSchema } from '../core'
import {
  buildDropTarget,
  computeInsertIndex,
  computeSnapAlignment,
  findDropContainerAt,
  findNodeElementAt,
  pointToStage,
  toStageRect,
} from '../utils/canvas-geometry'
import type { CandidateRect } from '../utils/canvas-geometry'
import type { DesignerApi } from './useDesigner'
import type { CanvasViewApi } from './useCanvasView'
import type {
  DragState,
  DropTarget,
  GuideLine,
  MarqueeState,
  ResizeState,
  StageRect,
} from '../types'

/**
 * 面板拖拽中的物料类型（跨组件共享）
 */
export const paletteDragType = shallowRef<string | null>(null)

/**
 * 顶层悬浮拖拽预览状态（高 z-index + 四周阴影，替代原生半透明拖拽幽灵图）
 */
export interface FloatingDragGhost {
  source: 'palette' | 'canvas'
  title: string
  icon: string
  count: number
  clientX: number
  clientY: number
  offsetX: number
  offsetY: number
  targetLabel?: string
  allowed?: boolean
  reason?: string
}

export const floatingDragGhost = shallowRef<FloatingDragGhost | null>(null)

interface CanvasDropBridge {
  updateHover: (
    clientX: number,
    clientY: number,
    type: string
  ) => DropTarget | null
  commitDrop: (clientX: number, clientY: number, type: string) => void
  cancelDrop: () => void
}

let activeCanvasDropBridge: CanvasDropBridge | null = null

export function startPaletteDrag(type: string, event: DragEvent) {
  paletteDragType.value = type
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('text/plain', type)
    event.dataTransfer.setData('application/x-wuhu-low-code-type', type)
  }
}

let activePaletteDragCleanup: (() => void) | null = null

export function endPaletteDrag() {
  activePaletteDragCleanup?.()
  paletteDragType.value = null
}

/**
 * 指针驱动的物料库拖拽：
 * - 移动距离 < 5px 视为普通点击并触发 onClick
 * - 移动距离 >= 5px 激活顶层高 z-index + 四周立体阴影的自定义悬浮卡片，彻底替代浏览器原生半透明拖拽图
 */
export function startPalettePointerDrag(
  type: string,
  event: PointerEvent,
  onClick?: () => void
) {
  if (event.button !== 0) return
  event.preventDefault()
  activePaletteDragCleanup?.()

  const activePointerId = event.pointerId
  const targetEl = event.currentTarget as HTMLElement | null
  const rect = targetEl?.getBoundingClientRect()
  const startX = event.clientX
  const startY = event.clientY
  const offsetX = rect
    ? Math.min(Math.max(event.clientX - rect.left, 16), 88)
    : 24
  const offsetY = rect
    ? Math.min(Math.max(event.clientY - rect.top, 14), 32)
    : 20

  const def = componentRegistry.getDefinition(type)
  const title = def?.title ?? type
  const icon = def?.icon ?? 'i-lucide:box'

  let dragging = false
  let cleaned = false
  let rafId = 0
  let latestPoint = { x: startX, y: startY }
  const prevCursor = document.body.style.cursor
  const prevUserSelect = document.body.style.userSelect

  function cleanup() {
    if (cleaned) return
    cleaned = true
    if (activePaletteDragCleanup === abortDrag) {
      activePaletteDragCleanup = null
    }
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    window.removeEventListener('pointermove', handleMove)
    window.removeEventListener('pointerup', handleUp)
    window.removeEventListener('pointercancel', handlePointerCancel)
    window.removeEventListener('keydown', handleKeyDown)
    window.removeEventListener('blur', handleWindowBlur)
    if (dragging) {
      document.body.style.cursor = prevCursor
      document.body.style.userSelect = prevUserSelect
    }
    paletteDragType.value = null
    floatingDragGhost.value = null
  }

  function abortDrag() {
    cleanup()
    activeCanvasDropBridge?.cancelDrop()
  }

  function flushMove() {
    rafId = 0
    if (!dragging) return
    const { x, y } = latestPoint
    const target = activeCanvasDropBridge?.updateHover(x, y, type) ?? null
    floatingDragGhost.value = {
      source: 'palette',
      title,
      icon,
      count: 1,
      clientX: x,
      clientY: y,
      offsetX,
      offsetY,
      targetLabel: target?.parentLabel,
      allowed: target ? target.allowed : undefined,
      reason: target?.reason,
    }
  }

  function handleMove(ev: PointerEvent) {
    if (ev.pointerId !== activePointerId) return
    latestPoint = { x: ev.clientX, y: ev.clientY }
    if (!dragging) {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 5) return
      dragging = true
      paletteDragType.value = type
      document.body.style.cursor = 'grabbing'
      document.body.style.userSelect = 'none'
      flushMove()
      return
    }
    if (!rafId) {
      rafId = requestAnimationFrame(flushMove)
    }
  }

  function handleUp(ev: PointerEvent) {
    if (ev.pointerId !== activePointerId) return
    const wasDragging = dragging
    cleanup()
    if (!wasDragging) {
      onClick?.()
      return
    }
    activeCanvasDropBridge?.commitDrop(ev.clientX, ev.clientY, type)
  }

  function handlePointerCancel(ev: PointerEvent) {
    if (ev.pointerId !== activePointerId) return
    abortDrag()
  }

  function handleWindowBlur() {
    abortDrag()
  }

  function handleKeyDown(ev: KeyboardEvent) {
    if (ev.key === 'Escape') {
      abortDrag()
    }
  }

  activePaletteDragCleanup = abortDrag
  window.addEventListener('pointermove', handleMove)
  window.addEventListener('pointerup', handleUp)
  window.addEventListener('pointercancel', handlePointerCancel)
  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('blur', handleWindowBlur)
}

export interface CanvasInteractionOptions {
  designer: DesignerApi
  view: CanvasViewApi
  viewport: Ref<HTMLElement | undefined>
  stage: Ref<HTMLElement | undefined>
  spacePressed: Ref<boolean>
}

type Gesture = 'none' | 'pan' | 'marquee' | 'drag' | 'resize'

/**
 * 高性能画布交互引擎：
 * - rAF 节流 pointermove / dragover，60fps 流畅无卡顿
 * - 基于 PageDocumentStore + DOM 注册表的逻辑直接子节点定位，完美支持 Card / Form / FormItem 等深包裹容器
 * - 不可变 shallowRef 状态更新，确保自由拖拽预览框、框选、缩放、对齐参考线实时响应
 */
export function useCanvasInteraction(options: CanvasInteractionOptions) {
  const { designer, view } = options

  const dragState = shallowRef<DragState | null>(null)
  const dropTarget = shallowRef<DropTarget | null>(null)
  const resizeState = shallowRef<ResizeState | null>(null)
  const guides = shallowRef<GuideLine[]>([])
  const marquee = shallowRef<MarqueeState>({
    active: false,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
  })

  let gesture: Gesture = 'none'
  let freeStart: { left: number; top: number } | null = null
  let freeStartStageRect: StageRect | null = null
  let resizeStartRect: StageRect | null = null
  let candidates: CandidateRect[] = []
  let moveRaf = 0
  let dragOverRaf = 0
  let latestPointerEvent: PointerEvent | null = null
  let latestDragOverPoint: { clientX: number; clientY: number } | null = null

  function doc() {
    return designer.activeDoc.value
  }

  function stageEl() {
    return options.stage.value
  }

  /**
   * 通过文档逻辑子关系 + O(1) DOM 注册表获取容器的直接逻辑子节点元素
   */
  function getLogicalChildElements(
    containerId: string,
    excludeIds: Set<string> = new Set()
  ): HTMLElement[] {
    const childIds = doc().getChildIds(containerId)
    const elements: HTMLElement[] = []
    for (const id of childIds) {
      if (excludeIds.has(id)) continue
      const el = designer.getNodeElement(id)
      if (el) elements.push(el)
    }
    return elements
  }

  function excludeSubtree(ids: string[]): Set<string> {
    const set = new Set<string>()
    for (const id of ids) {
      doc().collectSubtreeIds(id, set)
    }
    return set
  }

  function collectSnapCandidates(
    parentId: string,
    excludeId?: string
  ): CandidateRect[] {
    const stage = stageEl()
    if (!stage) return []
    const result: CandidateRect[] = []
    const parentEl =
      parentId === ROOT_ID
        ? (stage.querySelector(
            '[data-drop-container="__root__"]'
          ) as HTMLElement | null)
        : designer.getNodeElement(parentId)

    if (parentEl) {
      result.push({
        id: '__parent__',
        rect: toStageRect(parentEl, stage, view.zoom.value),
      })
    }

    for (const childId of doc().getChildIds(parentId)) {
      if (childId === excludeId) continue
      const el = designer.getNodeElement(childId)
      if (el) {
        result.push({
          id: childId,
          rect: toStageRect(el, stage, view.zoom.value),
        })
      }
    }
    return result
  }

  function resolveContainerMeta(containerId: string) {
    if (containerId === ROOT_ID) {
      return {
        label: '页面画布',
        layout: 'block' as LayoutMode,
        direction: 'column' as const,
      }
    }
    const node = doc().getNode(containerId)
    if (!node) {
      return {
        label: '容器',
        layout: 'block' as LayoutMode,
        direction: 'column' as const,
      }
    }
    const def = componentRegistry.getDefinition(node.type)
    const style = mergeStyle(node.style, designer.runtime.device.value)
    return {
      label: node.name || def?.title || node.type,
      layout: getLayout(style),
      direction: (style.direction ?? 'column') as 'row' | 'column',
    }
  }

  function resolveDropTarget(
    clientX: number,
    clientY: number,
    exclude: Set<string>,
    dragType?: string
  ): DropTarget | null {
    const stage = stageEl()
    if (!stage) return null
    const containerEl = findDropContainerAt(clientX, clientY, exclude)
    if (!containerEl) return null
    const containerId =
      containerEl.getAttribute('data-drop-container') ?? ROOT_ID
    if (containerId !== ROOT_ID && exclude.has(containerId)) return null

    const { label, layout, direction } = resolveContainerMeta(containerId)
    const owner =
      containerId === ROOT_ID ? undefined : doc().getNode(containerId)
    const def = owner ? componentRegistry.getDefinition(owner.type) : undefined

    let allowed = true
    let reason: string | undefined
    if (owner) {
      if (!def?.acceptsChildren) {
        allowed = false
        reason = '目标组件不是容器'
      } else if (
        dragType &&
        def.allowedChildren?.length &&
        !def.allowedChildren.includes(dragType)
      ) {
        allowed = false
        reason = `${label} 不支持放置 ${componentRegistry.getDefinition(dragType)?.title ?? dragType}`
      }
    }

    const childElements = getLogicalChildElements(containerId, exclude)
    const insertIndex = computeInsertIndex(
      childElements,
      clientX,
      clientY,
      layout,
      direction
    )

    return buildDropTarget({
      container: containerEl,
      containerId,
      parentLabel: label,
      childElements,
      index: insertIndex,
      layout,
      direction,
      stage,
      scale: view.zoom.value,
      allowed,
      reason,
    })
  }

  // ---------------- 指针事件：平移 / 选中 / 拖拽 / 框选 ----------------

  function onViewportPointerDown(event: PointerEvent) {
    if (event.button === 2) return
    const target = event.target as HTMLElement
    if (target.closest('[data-canvas-ui]')) return

    if (
      event.button === 1 ||
      (event.button === 0 && options.spacePressed.value)
    ) {
      event.preventDefault()
      view.startPan(event)
      gesture = 'pan'
      attachWindowListeners()
      return
    }

    if (event.button !== 0) return

    const nodeEl = findNodeElementAt(event.clientX, event.clientY)
    if (!nodeEl) {
      const stage = stageEl()
      if (!stage) return
      const pt = pointToStage(
        event.clientX,
        event.clientY,
        stage,
        view.zoom.value
      )
      marquee.value = {
        active: true,
        startX: pt.x,
        startY: pt.y,
        currentX: pt.x,
        currentY: pt.y,
      }
      if (!event.shiftKey) designer.clearSelection()
      gesture = 'marquee'
      attachWindowListeners()
      return
    }

    const id = nodeEl.getAttribute('data-node-id')
    if (!id) return
    const node = doc().getNode(id)
    if (!node) return

    if (event.shiftKey) {
      designer.toggleSelect(id)
    } else if (!designer.selectedIds.value.includes(id)) {
      designer.select(id)
    }

    if (node.meta?.locked) return

    dragState.value = {
      ids: [...designer.selectedIds.value],
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      target: null,
      free: null,
    }
    freeStart = null
    freeStartStageRect = null
    gesture = 'drag'
    attachWindowListeners()
  }

  function activateDrag(state: DragState): DragState {
    const next: DragState = { ...state, active: true }
    if (state.ids.length === 1) {
      const id = state.ids[0]
      const node = doc().getNode(id)
      const parentId = doc().getParentId(id)
      const parent = parentId === ROOT_ID ? undefined : doc().getNode(parentId)
      const parentLayout = parent
        ? getLayout(mergeStyle(parent.style, designer.runtime.device.value))
        : 'block'

      if (node && parentLayout === 'free') {
        freeStart = {
          left: Number(node.style?.left ?? 0),
          top: Number(node.style?.top ?? 0),
        }
        candidates = collectSnapCandidates(parentId, id)
        const stage = stageEl()
        const el = designer.getNodeElement(id)
        if (stage && el) {
          freeStartStageRect = toStageRect(el, stage, view.zoom.value)
          next.freeSize = {
            width: freeStartStageRect.width,
            height: freeStartStageRect.height,
          }
          next.free = { ...freeStart }
        }
      }
    }
    return next
  }

  function processDragMove(event: PointerEvent) {
    let state = dragState.value
    if (!state) return
    if (!state.active) {
      const dist = Math.hypot(
        event.clientX - state.startX,
        event.clientY - state.startY
      )
      if (dist < 4) return
      state = activateDrag(state)
    }

    // 自由布局拖拽：更新预览框 + 对齐参考线
    if (freeStart && freeStartStageRect && state.ids.length === 1) {
      const dx = (event.clientX - state.startX) / view.zoom.value
      const dy = (event.clientY - state.startY) / view.zoom.value
      const rawLeft = Math.round(freeStart.left + dx)
      const rawTop = Math.round(freeStart.top + dy)
      const movingRect: StageRect = {
        x: freeStartStageRect.x + (rawLeft - freeStart.left),
        y: freeStartStageRect.y + (rawTop - freeStart.top),
        width: freeStartStageRect.width,
        height: freeStartStageRect.height,
      }
      const snap = computeSnapAlignment(
        movingRect,
        candidates,
        6 / view.zoom.value
      )
      const left = Math.round(rawLeft + (snap.deltaX ?? 0))
      const top = Math.round(rawTop + (snap.deltaY ?? 0))
      guides.value = snap.guides
      dragState.value = {
        ...state,
        free: { left, top },
        target: null,
      }
      dropTarget.value = null
      return
    }

    // 流式/Flex/Grid 布局拖拽：计算目标容器与精准插入指示线 + 更新高 z-index 悬浮阴影预览卡片
    const exclude = excludeSubtree(state.ids)
    const primaryNode = doc().getNode(state.ids[0])
    const dragType = primaryNode?.type
    const def = dragType ? componentRegistry.getDefinition(dragType) : undefined
    const target = resolveDropTarget(
      event.clientX,
      event.clientY,
      exclude,
      dragType
    )
    const isSelfTarget = Boolean(target && state.ids.includes(target.parentId))
    const resolvedTarget = isSelfTarget ? null : target
    dropTarget.value = resolvedTarget
    dragState.value = { ...state, target: resolvedTarget }
    guides.value = []
    floatingDragGhost.value = {
      source: 'canvas',
      title: primaryNode?.name || def?.title || dragType || '组件',
      icon: def?.icon ?? 'i-lucide:box',
      count: state.ids.length,
      clientX: event.clientX,
      clientY: event.clientY,
      offsetX: -14,
      offsetY: -14,
      targetLabel: resolvedTarget?.parentLabel,
      allowed: resolvedTarget ? resolvedTarget.allowed : undefined,
      reason: resolvedTarget?.reason,
    }
  }

  function endDrag() {
    const state = dragState.value
    if (state?.active) {
      if (state.free && state.ids.length === 1 && freeStart) {
        const id = state.ids[0]
        if (
          state.free.left !== freeStart.left ||
          state.free.top !== freeStart.top
        ) {
          designer.updateNode(
            id,
            { style: { left: state.free.left, top: state.free.top } },
            { label: '移动组件' }
          )
        }
      } else if (state.target?.allowed) {
        const target = state.target
        const single = state.ids.length === 1 ? state.ids[0] : undefined
        const curParent = single ? doc().getParentId(single) : undefined
        const curIndex = single ? doc().indexOf(single) : -1
        const unchanged =
          single !== undefined &&
          curParent === target.parentId &&
          (curIndex === target.index || curIndex + 1 === target.index)
        if (!unchanged) {
          designer.moveNodes(state.ids, target.parentId, target.index)
        }
      }
    }
    dragState.value = null
    dropTarget.value = null
    floatingDragGhost.value = null
    guides.value = []
    freeStart = null
    freeStartStageRect = null
    candidates = []
  }

  function processMarqueeMove(event: PointerEvent) {
    const stage = stageEl()
    if (!stage || !marquee.value.active) return
    const pt = pointToStage(
      event.clientX,
      event.clientY,
      stage,
      view.zoom.value
    )
    marquee.value = {
      ...marquee.value,
      currentX: pt.x,
      currentY: pt.y,
    }
  }

  function endMarquee(event: PointerEvent) {
    const stage = stageEl()
    const m = marquee.value
    if (stage && m.active) {
      const moved = Math.hypot(
        (m.currentX - m.startX) * view.zoom.value,
        (m.currentY - m.startY) * view.zoom.value
      )
      if (moved >= 4) {
        const box: StageRect = {
          x: Math.min(m.startX, m.currentX),
          y: Math.min(m.startY, m.currentY),
          width: Math.abs(m.currentX - m.startX),
          height: Math.abs(m.currentY - m.startY),
        }
        const matched: string[] = []
        doc().walk((node) => {
          const el = designer.getNodeElement(node.id)
          if (!el) return
          const r = toStageRect(el, stage, view.zoom.value)
          const hit =
            r.x < box.x + box.width &&
            r.x + r.width > box.x &&
            r.y < box.y + box.height &&
            r.y + r.height > box.y
          if (hit) matched.push(node.id)
        })
        const set = new Set(matched)
        const topMatched = matched.filter((id) => {
          let parent = doc().getParentId(id)
          while (parent !== ROOT_ID) {
            if (set.has(parent)) return false
            parent = doc().getParentId(parent)
          }
          return true
        })
        if (event.shiftKey) {
          designer.selectMany([...designer.selectedIds.value, ...topMatched])
        } else {
          designer.selectMany(topMatched)
        }
      }
    }
    marquee.value = { ...m, active: false }
  }

  // ---------------- 缩放调整尺寸（由集中式 CanvasOverlay 手柄触发） ----------------

  function startResize(nodeId: string, handle: string, event: PointerEvent) {
    event.preventDefault()
    event.stopPropagation()
    const node = doc().getNode(nodeId)
    const el = designer.getNodeElement(nodeId)
    const stage = stageEl()
    if (!node || !el || !stage || node.meta?.locked) return

    const parentId = doc().getParentId(nodeId)
    const parent = parentId === ROOT_ID ? undefined : doc().getNode(parentId)
    const parentLayout = parent
      ? getLayout(mergeStyle(parent.style, designer.runtime.device.value))
      : 'block'
    const isFree =
      parentLayout === 'free' || node.style?.position === 'absolute'

    const rect = toStageRect(el, stage, view.zoom.value)
    resizeStartRect = rect
    candidates = isFree ? collectSnapCandidates(parentId, nodeId) : []

    resizeState.value = {
      id: nodeId,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      left: Number(node.style?.left ?? Math.round(rect.x)),
      top: Number(node.style?.top ?? Math.round(rect.y)),
      isFree,
    }
    gesture = 'resize'
    attachWindowListeners()
  }

  function processResizeMove(event: PointerEvent) {
    const state = resizeState.value
    const startRect = resizeStartRect
    if (!state || !startRect) return

    const dx = (event.clientX - state.startX) / view.zoom.value
    const dy = (event.clientY - state.startY) / view.zoom.value
    const h = state.handle
    let width = startRect.width
    let height = startRect.height
    let left = state.left
    let top = state.top

    const startNode = doc().getNode(state.id)
    const baseLeft = Number(startNode?.style?.left ?? Math.round(startRect.x))
    const baseTop = Number(startNode?.style?.top ?? Math.round(startRect.y))

    if (h.includes('e')) width = Math.max(24, startRect.width + dx)
    if (h.includes('s')) height = Math.max(20, startRect.height + dy)
    if (h.includes('w')) {
      width = Math.max(24, startRect.width - dx)
      if (state.isFree) left = baseLeft + (startRect.width - width)
    }
    if (h.includes('n')) {
      height = Math.max(20, startRect.height - dy)
      if (state.isFree) top = baseTop + (startRect.height - height)
    }

    resizeState.value = {
      ...state,
      width: Math.round(width),
      height: Math.round(height),
      left: Math.round(left),
      top: Math.round(top),
    }
  }

  function toRelativeWidth(
    nodeId: string,
    pixelWidth: number
  ): string | undefined {
    const parentId = doc().getParentId(nodeId)
    const parentEl =
      parentId === ROOT_ID
        ? (stageEl()?.querySelector(
            '[data-drop-container="__root__"]'
          ) as HTMLElement | null)
        : designer.getNodeElement(parentId)
    if (!parentEl) return undefined
    const computedStyle = window.getComputedStyle(parentEl)
    const contentWidth =
      parentEl.clientWidth -
      Number.parseFloat(computedStyle.paddingLeft || '0') -
      Number.parseFloat(computedStyle.paddingRight || '0')
    if (contentWidth <= 0) return undefined
    const percent = Math.round((pixelWidth / contentWidth) * 1000) / 10
    if (percent <= 0 || percent > 100) return undefined
    return `${percent}%`
  }

  function endResize() {
    const state = resizeState.value
    const startRect = resizeStartRect
    if (state && startRect) {
      const stylePatch: Partial<StyleSchema> = {}
      const changedW = Math.abs(state.width - Math.round(startRect.width)) >= 1
      const changedH =
        Math.abs(state.height - Math.round(startRect.height)) >= 1

      if (changedW) {
        if (state.isFree) {
          stylePatch.width = state.width
        } else {
          stylePatch.width =
            toRelativeWidth(state.id, state.width) ?? state.width
        }
      }
      if (changedH) {
        stylePatch.height = state.height
      }
      if (
        state.isFree &&
        (state.handle.includes('w') || state.handle.includes('n'))
      ) {
        stylePatch.left = state.left
        stylePatch.top = state.top
      }
      if (Object.keys(stylePatch).length) {
        designer.updateNode(
          state.id,
          { style: stylePatch },
          { label: '调整尺寸' }
        )
      }
    }
    resizeState.value = null
    resizeStartRect = null
    guides.value = []
    candidates = []
  }

  // ---------------- 左侧物料面板拖入画布（rAF 节流） ----------------

  function onViewportDragOver(event: DragEvent) {
    const type =
      paletteDragType.value ||
      event.dataTransfer?.getData('application/x-wuhu-low-code-type')
    if (!type) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'

    latestDragOverPoint = { clientX: event.clientX, clientY: event.clientY }
    if (dragOverRaf) return
    dragOverRaf = requestAnimationFrame(() => {
      dragOverRaf = 0
      const pt = latestDragOverPoint
      const activeType = paletteDragType.value
      if (!pt || !activeType) return
      dropTarget.value = resolveDropTarget(
        pt.clientX,
        pt.clientY,
        new Set(),
        activeType
      )
    })
  }

  function onViewportDragLeave(event: DragEvent) {
    const viewport = options.viewport.value
    if (!viewport) return
    const related = event.relatedTarget
    if (related instanceof Node && viewport.contains(related)) return
    if (dragOverRaf) {
      cancelAnimationFrame(dragOverRaf)
      dragOverRaf = 0
    }
    dropTarget.value = null
  }

  function onViewportDrop(event: DragEvent) {
    const type =
      paletteDragType.value ||
      event.dataTransfer?.getData('application/x-wuhu-low-code-type')
    if (!type) return
    event.preventDefault()
    if (dragOverRaf) {
      cancelAnimationFrame(dragOverRaf)
      dragOverRaf = 0
    }
    const target =
      dropTarget.value ??
      resolveDropTarget(event.clientX, event.clientY, new Set(), type)
    dropTarget.value = null
    endPaletteDrag()
    if (!target || !target.allowed) return
    designer.addNode(type, {
      parentId: target.parentId,
      index: target.index,
    })
  }

  // ---------------- 全局窗口监听管理 ----------------

  let attached = false

  function onWindowPointerMove(event: PointerEvent) {
    if (gesture === 'pan') {
      view.updatePan(event)
      return
    }
    latestPointerEvent = event
    if (moveRaf) return
    moveRaf = requestAnimationFrame(() => {
      moveRaf = 0
      const ev = latestPointerEvent
      if (!ev) return
      switch (gesture) {
        case 'marquee':
          processMarqueeMove(ev)
          break
        case 'drag':
          processDragMove(ev)
          break
        case 'resize':
          processResizeMove(ev)
          break
        default:
          break
      }
    })
  }

  function onWindowPointerUp(event: PointerEvent) {
    if (moveRaf) {
      cancelAnimationFrame(moveRaf)
      moveRaf = 0
    }
    switch (gesture) {
      case 'pan':
        view.endPan()
        break
      case 'marquee':
        endMarquee(event)
        break
      case 'drag':
        endDrag()
        break
      case 'resize':
        endResize()
        break
      default:
        break
    }
    gesture = 'none'
    latestPointerEvent = null
    detachWindowListeners()
  }

  function attachWindowListeners() {
    if (attached) return
    attached = true
    window.addEventListener('pointermove', onWindowPointerMove)
    window.addEventListener('pointerup', onWindowPointerUp)
    window.addEventListener('pointercancel', onWindowPointerUp)
  }

  function detachWindowListeners() {
    if (!attached) return
    attached = false
    window.removeEventListener('pointermove', onWindowPointerMove)
    window.removeEventListener('pointerup', onWindowPointerUp)
    window.removeEventListener('pointercancel', onWindowPointerUp)
  }

  const bridge: CanvasDropBridge = {
    updateHover(clientX, clientY, type) {
      const viewport = options.viewport.value
      if (!viewport) {
        dropTarget.value = null
        return null
      }
      const rect = viewport.getBoundingClientRect()
      const insideViewport =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      if (!insideViewport) {
        dropTarget.value = null
        return null
      }
      const target = resolveDropTarget(clientX, clientY, new Set(), type)
      dropTarget.value = target
      return target
    },
    commitDrop(clientX, clientY, type) {
      const target =
        dropTarget.value ?? this.updateHover(clientX, clientY, type)
      dropTarget.value = null
      if (!target || !target.allowed) return
      designer.addNode(type, {
        parentId: target.parentId,
        index: target.index,
      })
    },
    cancelDrop() {
      dropTarget.value = null
    },
  }
  activeCanvasDropBridge = bridge

  function dispose() {
    activePaletteDragCleanup?.()
    if (activeCanvasDropBridge === bridge) {
      activeCanvasDropBridge = null
    }
    if (moveRaf) cancelAnimationFrame(moveRaf)
    if (dragOverRaf) cancelAnimationFrame(dragOverRaf)
    detachWindowListeners()
    floatingDragGhost.value = null
    endPaletteDrag()
  }

  return {
    dragState,
    dropTarget,
    resizeState,
    guides,
    marquee,
    startResize,
    onViewportPointerDown,
    onViewportDragOver,
    onViewportDragLeave,
    onViewportDrop,
    dispose,
  }
}
