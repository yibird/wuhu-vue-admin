<template>
  <div class="lc-overlay" aria-hidden="true">
    <!-- 悬浮框 -->
    <div
      v-if="hoverBox"
      class="lc-overlay__hover"
      :style="boxStyle(hoverBox.rect)"
    >
      <div class="lc-overlay__hover-tag">{{ hoverBox.label }}</div>
    </div>

    <!-- 多选与主选框 -->
    <div
      v-for="item in selectedBoxes"
      :key="item.id"
      class="lc-overlay__select"
      :class="{
        'is-primary': item.primary,
        'is-locked': item.locked,
        'is-inside-top': item.rect.y < 36,
      }"
      :style="boxStyle(item.rect)"
    >
      <!-- 节点标签 -->
      <div class="lc-overlay__badge" data-canvas-ui>
        <Icon :name="item.icon" :size="11" />
        <span class="truncate">{{ item.label }}</span>
        <Icon v-if="item.locked" name="i-lucide:lock" :size="10" />
      </div>

      <!-- 主选中节点悬浮操作栏 -->
      <div
        v-if="item.primary && !resizeState && !dragState?.active"
        class="lc-overlay__actions"
        data-canvas-ui
        @pointerdown.stop
      >
        <a-tooltip
          v-if="item.parentId !== ROOT_ID"
          title="选中父容器"
          placement="top"
        >
          <button
            class="lc-overlay__act-btn"
            type="button"
            @click.stop="designer.select(item.parentId)"
          >
            <Icon name="i-lucide:arrow-up-left" :size="13" />
          </button>
        </a-tooltip>
        <a-tooltip title="复制副本 (Ctrl+D)" placement="top">
          <button
            class="lc-overlay__act-btn"
            type="button"
            @click.stop="designer.duplicateNodes([item.id])"
          >
            <Icon name="i-lucide:copy" :size="13" />
          </button>
        </a-tooltip>
        <a-tooltip title="上移" placement="top">
          <button
            class="lc-overlay__act-btn"
            type="button"
            :disabled="!item.canMoveUp"
            @click.stop="designer.reorderNode(item.id, 'up')"
          >
            <Icon name="i-lucide:arrow-up" :size="13" />
          </button>
        </a-tooltip>
        <a-tooltip title="下移" placement="top">
          <button
            class="lc-overlay__act-btn"
            type="button"
            :disabled="!item.canMoveDown"
            @click.stop="designer.reorderNode(item.id, 'down')"
          >
            <Icon name="i-lucide:arrow-down" :size="13" />
          </button>
        </a-tooltip>
        <a-tooltip title="删除 (Delete)" placement="top">
          <button
            class="lc-overlay__act-btn is-danger"
            type="button"
            @click.stop="designer.removeNodes([item.id])"
          >
            <Icon name="i-lucide:trash-2" :size="13" />
          </button>
        </a-tooltip>
        <a-dropdown
          :menu="{
            items: moreItems(item),
            onClick: (info: { key: string | number }) =>
              onMoreClick(item.id, info.key),
          }"
          :trigger="['click']"
          placement="bottomRight"
        >
          <button class="lc-overlay__act-btn" type="button" @click.stop>
            <Icon name="i-lucide:ellipsis" :size="13" />
          </button>
        </a-dropdown>
      </div>

      <!-- 8 方向缩放手柄 -->
      <template v-if="item.primary && !item.locked && !dragState?.active">
        <span
          v-for="handle in RESIZE_HANDLES"
          :key="handle.key"
          class="lc-overlay__handle"
          :class="`is-${handle.key}`"
          :style="{ cursor: handle.cursor }"
          data-canvas-ui
          @pointerdown.stop="emits('start-resize', item.id, handle.key, $event)"
        />
      </template>
    </div>

    <!-- 实时缩放尺寸预览框 -->
    <div
      v-if="resizePreviewBox"
      class="lc-overlay__resize-ghost"
      :style="boxStyle(resizePreviewBox)"
    >
      <span class="lc-overlay__size-pill">
        {{ resizeState?.width }} × {{ resizeState?.height }}
      </span>
    </div>

    <!-- 自由布局拖拽预览框 -->
    <div
      v-if="freeGhostBox"
      class="lc-overlay__drag-ghost"
      :style="boxStyle(freeGhostBox)"
    >
      <span class="lc-overlay__size-pill">
        X {{ dragState?.free?.left }} · Y {{ dragState?.free?.top }}
      </span>
    </div>

    <!-- 对齐参考线 -->
    <div
      v-for="guide in guides"
      :key="guide.id"
      class="lc-overlay__guide"
      :class="`is-${guide.orientation}`"
      :style="guideStyle(guide)"
    />

    <!-- 拖拽放置容器高亮与精准插入线 -->
    <template v-if="dropTarget">
      <div
        class="lc-overlay__drop-container"
        :class="{ 'is-forbidden': !dropTarget.allowed }"
        :style="boxStyle(dropTarget.containerRect)"
      >
        <span class="lc-overlay__drop-label">
          {{
            dropTarget.allowed
              ? `放入 ${dropTarget.parentLabel}`
              : dropTarget.reason || '不可放置'
          }}
        </span>
      </div>
      <div
        v-if="dropTarget.allowed"
        class="lc-overlay__drop-line"
        :class="`is-${dropTarget.indicator.direction}`"
        :style="indicatorStyle(dropTarget)"
      />
    </template>

    <!-- 框选区域 -->
    <div
      v-if="marquee.active"
      class="lc-overlay__marquee"
      :style="marqueeStyle"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, shallowRef, watch } from 'vue'
import type { CSSProperties } from 'vue'
import { Icon } from '@/components/icon'

import { componentRegistry, ROOT_ID } from '../../core'
import { useDesignerContext } from '../../hooks'
import { toStageRect } from '../../utils/canvas-geometry'
import type {
  DragState,
  DropTarget,
  GuideLine,
  MarqueeState,
  ResizeState,
  StageRect,
} from '../../types'

const props = defineProps<{
  stageEl: HTMLElement | undefined
  zoom: number
  dropTarget: DropTarget | null
  dragState: DragState | null
  resizeState: ResizeState | null
  guides: GuideLine[]
  marquee: MarqueeState
}>()

const emits = defineEmits<{
  'start-resize': [nodeId: string, handle: string, event: PointerEvent]
}>()

const designer = useDesignerContext()

const RESIZE_HANDLES = [
  { key: 'nw', cursor: 'nwse-resize' },
  { key: 'n', cursor: 'ns-resize' },
  { key: 'ne', cursor: 'nesw-resize' },
  { key: 'e', cursor: 'ew-resize' },
  { key: 'se', cursor: 'nwse-resize' },
  { key: 's', cursor: 'ns-resize' },
  { key: 'sw', cursor: 'nesw-resize' },
  { key: 'w', cursor: 'ew-resize' },
]

interface OverlayNodeBox {
  id: string
  label: string
  icon: string
  locked: boolean
  primary: boolean
  parentId: string
  canMoveUp: boolean
  canMoveDown: boolean
  rect: StageRect
}

const measureTick = shallowRef(0)
let rafId = 0
let resizeObserver: ResizeObserver | undefined

function scheduleMeasure() {
  if (rafId) return
  rafId = requestAnimationFrame(() => {
    rafId = 0
    measureTick.value += 1
  })
}

function observeSelection() {
  resizeObserver?.disconnect()
  const ids = designer.selectedIds.value
  if (!ids.length) return
  resizeObserver = new ResizeObserver(scheduleMeasure)
  for (const id of ids) {
    const el = designer.getNodeElement(id)
    if (el) resizeObserver.observe(el)
  }
  if (props.stageEl) resizeObserver.observe(props.stageEl)
}

watch(
  () => [
    designer.selectedIds.value,
    designer.activeDoc.value.structureVersion.value,
    designer.overlayRevision.value,
    designer.deviceSize.value.width,
    designer.deviceSize.value.height,
    designer.previewDevice.value,
  ],
  () => {
    nextTick(() => {
      observeSelection()
      scheduleMeasure()
    })
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  if (rafId) cancelAnimationFrame(rafId)
})

function measureNodeRect(id: string): StageRect | null {
  const stage = props.stageEl
  const el = designer.getNodeElement(id)
  if (!stage || !el || !el.isConnected) return null
  return toStageRect(el, stage, props.zoom)
}

const hoverBox = computed<{ label: string; rect: StageRect } | null>(() => {
  measureTick.value
  const id = designer.hoveredId.value
  if (!id || designer.selectedIds.value.includes(id)) return null
  if (props.dragState?.active || props.resizeState) return null
  const node = designer.activeDoc.value.getNode(id)
  if (!node) return null
  const rect = measureNodeRect(id)
  if (!rect) return null
  const def = componentRegistry.getDefinition(node.type)
  return {
    label: node.name || def?.title || node.type,
    rect,
  }
})

const selectedBoxes = computed<OverlayNodeBox[]>(() => {
  measureTick.value
  const doc = designer.activeDoc.value
  const primaryId = designer.primarySelectedId.value
  const result: OverlayNodeBox[] = []

  for (const id of designer.selectedIds.value) {
    const node = doc.getNodeRef(id)?.value
    if (!node || node.meta?.hidden) continue
    const rect = measureNodeRect(id)
    if (!rect) continue
    const def = componentRegistry.getDefinition(node.type)
    const parentId = doc.getParentId(id)
    const siblings = doc.getChildIds(parentId)
    const pos = siblings.indexOf(id)
    result.push({
      id,
      label: node.name || def?.title || node.type,
      icon: def?.icon ?? 'i-lucide:box',
      locked: Boolean(node.meta?.locked),
      primary: id === primaryId,
      parentId,
      canMoveUp: pos > 0,
      canMoveDown: pos >= 0 && pos < siblings.length - 1,
      rect,
    })
  }
  return result
})

const resizePreviewBox = computed<StageRect | null>(() => {
  const state = props.resizeState
  if (!state) return null
  const current = measureNodeRect(state.id)
  if (!current) return null
  return {
    x: current.x,
    y: current.y,
    width: state.width,
    height: state.height,
  }
})

const freeGhostBox = computed<StageRect | null>(() => {
  const state = props.dragState
  if (!state?.active || !state.free || state.ids.length !== 1) return null
  const nodeId = state.ids[0]
  const current = measureNodeRect(nodeId)
  const node = designer.activeDoc.value.getNode(nodeId)
  if (!current || !node) return null
  const origLeft = Number(node.style?.left ?? 0)
  const origTop = Number(node.style?.top ?? 0)
  return {
    x: current.x + (state.free.left - origLeft),
    y: current.y + (state.free.top - origTop),
    width: state.freeSize?.width ?? current.width,
    height: state.freeSize?.height ?? current.height,
  }
})

const marqueeStyle = computed<CSSProperties>(() => {
  const { startX, startY, currentX, currentY } = props.marquee
  return {
    left: `${Math.min(startX, currentX)}px`,
    top: `${Math.min(startY, currentY)}px`,
    width: `${Math.abs(currentX - startX)}px`,
    height: `${Math.abs(currentY - startY)}px`,
  }
})

function boxStyle(rect: StageRect): CSSProperties {
  return {
    left: `${rect.x}px`,
    top: `${rect.y}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  }
}

function indicatorStyle(target: DropTarget): CSSProperties {
  const { indicator } = target
  if (indicator.direction === 'vertical') {
    return {
      left: `${indicator.x - 1}px`,
      top: `${indicator.y}px`,
      width: '2px',
      height: `${indicator.length}px`,
    }
  }
  return {
    left: `${indicator.x}px`,
    top: `${indicator.y - 1}px`,
    width: `${indicator.length}px`,
    height: '2px',
  }
}

function guideStyle(guide: GuideLine): CSSProperties {
  if (guide.orientation === 'vertical') {
    return {
      left: `${guide.position}px`,
      top: `${guide.start}px`,
      width: '1px',
      height: `${Math.max(guide.end - guide.start, 0)}px`,
    }
  }
  return {
    left: `${guide.start}px`,
    top: `${guide.position}px`,
    width: `${Math.max(guide.end - guide.start, 0)}px`,
    height: '1px',
  }
}

function moreItems(item: OverlayNodeBox) {
  return [
    { key: 'front', label: '置于顶层' },
    { key: 'back', label: '置于底层' },
    { type: 'divider' as const },
    { key: 'move-out', label: '移出容器', disabled: item.parentId === ROOT_ID },
    { key: 'wrap-flex', label: '包裹进弹性容器' },
    { key: 'wrap-grid', label: '包裹进栅格容器' },
    { type: 'divider' as const },
    { key: 'lock', label: item.locked ? '解锁' : '锁定' },
    { key: 'hide', label: '隐藏' },
  ]
}

function onMoreClick(id: string, key: string | number) {
  switch (key) {
    case 'front':
      designer.bringToFront(id)
      break
    case 'back':
      designer.sendToBack(id)
      break
    case 'move-out':
      designer.moveOut(id)
      break
    case 'wrap-flex':
      designer.wrapInContainer([id], 'Flex')
      break
    case 'wrap-grid':
      designer.wrapInContainer([id], 'Grid')
      break
    case 'lock':
      designer.toggleLock(id)
      break
    case 'hide':
      designer.toggleHidden(id)
      break
    default:
      break
  }
}
</script>

<style scoped lang="less">
.lc-overlay {
  position: absolute;
  inset: 0;
  z-index: 30;
  pointer-events: none;
}

.lc-overlay__hover {
  position: absolute;
  box-sizing: border-box;
  border: 1px dashed rgb(var(--w-color-primary) / 75%);
  border-radius: 3px;
}

.lc-overlay__hover-tag {
  position: absolute;
  top: -1px;
  left: -1px;
  padding: 1px 6px;
  font-size: 11px;
  line-height: 16px;
  color: rgb(var(--w-color-primary));
  white-space: nowrap;
  background: rgb(var(--w-bg-overlay));
  border: 1px solid rgb(var(--w-color-primary) / 60%);
  border-radius: 3px;
  transform: translateY(-100%);
}

.lc-overlay__select {
  position: absolute;
  box-sizing: border-box;
  border: 2px solid rgb(var(--w-color-primary));
  border-radius: 3px;

  &.is-locked {
    border-color: rgb(var(--w-color-warning));
    border-style: dashed;
  }
}

.lc-overlay__badge {
  position: absolute;
  top: -2px;
  left: -2px;
  display: inline-flex;
  gap: 4px;
  align-items: center;
  max-width: 200px;
  padding: 2px 7px;
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
  color: #fff;
  pointer-events: auto;
  background: rgb(var(--w-color-primary));
  border-radius: 4px 4px 4px 0;
  transform: translateY(-100%);
}

.lc-overlay__select.is-locked .lc-overlay__badge {
  background: rgb(var(--w-color-warning));
}

.lc-overlay__select.is-inside-top .lc-overlay__badge {
  top: 2px;
  left: 2px;
  border-radius: 4px;
  transform: none;
}

.lc-overlay__actions {
  position: absolute;
  top: -6px;
  right: -2px;
  display: inline-flex;
  gap: 2px;
  align-items: center;
  padding: 3px;
  pointer-events: auto;
  background: rgb(var(--w-bg-overlay));
  border: 1px solid rgb(var(--w-border-regular));
  border-radius: 7px;
  box-shadow: var(--w-shadow-overlay);
  transform: translateY(-100%);
}

.lc-overlay__select.is-inside-top .lc-overlay__actions {
  top: 4px;
  right: 4px;
  transform: none;
}

.lc-overlay__act-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 5px;
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover:not(:disabled) {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 10%);
  }

  &:disabled {
    color: rgb(var(--w-text-disabled));
    cursor: not-allowed;
  }

  &.is-danger:hover:not(:disabled) {
    color: rgb(var(--w-color-error));
    background: rgb(var(--w-color-error) / 10%);
  }
}

.lc-overlay__handle {
  position: absolute;
  z-index: 2;
  width: 8px;
  height: 8px;
  pointer-events: auto;
  background: #fff;
  border: 1.5px solid rgb(var(--w-color-primary));
  border-radius: 2px;
  box-shadow: 0 1px 2px rgb(15 23 42 / 18%);

  &.is-nw {
    top: -4px;
    left: -4px;
  }

  &.is-n {
    top: -4px;
    left: 50%;
    transform: translateX(-50%);
  }

  &.is-ne {
    top: -4px;
    right: -4px;
  }

  &.is-e {
    top: 50%;
    right: -4px;
    transform: translateY(-50%);
  }

  &.is-se {
    right: -4px;
    bottom: -4px;
  }

  &.is-s {
    bottom: -4px;
    left: 50%;
    transform: translateX(-50%);
  }

  &.is-sw {
    bottom: -4px;
    left: -4px;
  }

  &.is-w {
    top: 50%;
    left: -4px;
    transform: translateY(-50%);
  }
}

.lc-overlay__resize-ghost,
.lc-overlay__drag-ghost {
  position: absolute;
  z-index: 60;
  box-sizing: border-box;
  background: rgb(var(--w-bg-container) / 92%);
  border: 0;
  border-radius: 6px;
  box-shadow:
    0 0 24px rgb(15 23 42 / 14%),
    0 10px 28px rgb(15 23 42 / 16%),
    0 3px 10px rgb(15 23 42 / 10%);
}

.lc-overlay__size-pill {
  position: absolute;
  right: 4px;
  bottom: -24px;
  padding: 2px 6px;
  font-size: 10px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
  background: rgb(var(--w-color-primary));
  border-radius: 4px;
}

.lc-overlay__guide {
  position: absolute;
  background: rgb(var(--w-color-error));
}

.lc-overlay__drop-container {
  position: absolute;
  box-sizing: border-box;
  background: rgb(var(--w-color-primary) / 4%);
  border: 1.5px dashed rgb(var(--w-color-primary) / 75%);
  border-radius: 4px;

  &.is-forbidden {
    background: rgb(var(--w-color-error) / 6%);
    border-color: rgb(var(--w-color-error) / 80%);
  }
}

.lc-overlay__drop-label {
  position: absolute;
  top: 4px;
  right: 4px;
  padding: 1px 6px;
  font-size: 10px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
  background: rgb(var(--w-color-primary));
  border-radius: 3px;
}

.lc-overlay__drop-container.is-forbidden .lc-overlay__drop-label {
  background: rgb(var(--w-color-error));
}

.lc-overlay__drop-line {
  position: absolute;
  background: rgb(var(--w-color-primary));
  border-radius: 2px;
  box-shadow: 0 0 0 1px rgb(var(--w-color-primary) / 30%);

  &::before,
  &::after {
    position: absolute;
    width: 6px;
    height: 6px;
    content: '';
    background: rgb(var(--w-color-primary));
    border-radius: 50%;
  }

  &.is-horizontal::before {
    top: -2px;
    left: -3px;
  }

  &.is-horizontal::after {
    top: -2px;
    right: -3px;
  }

  &.is-vertical::before {
    top: -3px;
    left: -2px;
  }

  &.is-vertical::after {
    bottom: -3px;
    left: -2px;
  }
}

.lc-overlay__marquee {
  position: absolute;
  background: rgb(var(--w-color-primary) / 10%);
  border: 1px solid rgb(var(--w-color-primary));
  border-radius: 2px;
}
</style>
