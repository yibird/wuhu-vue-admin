<template>
  <div
    ref="nodeRef"
    class="canvas-node group relative min-w-0 select-none"
    :class="{
      'is-dragging': isDraggingSelf,
      'is-drag-active': isDraggingAny,
      'is-resizing': isResizingSelf,
      'is-hidden-field': node.state?.hidden,
    }"
    :data-node-id="node.id"
    :style="nodeGridStyle"
    @click.stop="canvas.selectNode(node.id)"
    @contextmenu.stop.prevent="canvas.openContextMenu($event, node)"
  >
    <!-- 拖拽插入指示线（前） -->
    <div
      v-if="isDropBefore"
      class="pointer-events-none absolute z-30 rounded-full bg-primary"
      :class="
        isHorizontalDrop
          ? 'drop-indicator-y -left-1 top-0 bottom-0 w-2'
          : 'drop-indicator-x -top-10 h-2'
      "
      :style="isHorizontalDrop ? undefined : horizontalDropLineStyle"
    />

    <!-- 节点主卡片 -->
    <div
      ref="cardRef"
      class="node-card relative h-full rounded-8 border-1 py-10 transition-[border-color,background-color,box-shadow] duration-150"
      :class="[viewport === 'mobile' ? 'px-10' : 'px-12', cardClass]"
    >
      <!--
        虚线边框层：选中 / 拖拽中 / 调宽中 / 拖拽落点共用同一套参数（10/6、可见 1.5px）。
        未激活时保留该层作为 hover 预览，靠透明度切换
      -->
      <div
        v-if="isDashedActive || !hasError"
        class="node-dashed-border pointer-events-none absolute -inset-1px z-10 overflow-hidden rounded-8 transition-opacity duration-150"
        :class="
          isDashedActive
            ? 'is-selected text-primary opacity-100'
            : 'text-primary/45 opacity-0'
        "
        aria-hidden="true"
      >
        <svg class="block size-full" width="100%" height="100%">
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            rx="8"
            ry="8"
            fill="none"
            stroke="currentColor"
            :stroke-width="isDashedActive ? 3 : 2.5"
            stroke-dasharray="10 6"
          />
        </svg>
      </div>

      <!-- 顶部悬浮工具栏（hover 或选中时显现，停靠在卡片右上外侧，不遮挡内部控件） -->
      <div
        class="node-action-bar absolute bottom-[calc(100%+4px)] right-0 z-30 flex items-center gap-2 rounded-8 bg-overlay px-5 py-3 transition-opacity duration-150"
        :class="
          isDraggingAny || isResizingSelf
            ? 'pointer-events-none opacity-0'
            : isSelected
              ? 'is-visible opacity-100'
              : 'pointer-events-none opacity-0'
        "
        @click.stop
      >
        <span
          class="size-28 flex cursor-grab items-center justify-center rounded-6 text-secondary transition-colors hover:(bg-hover text-primary) active:cursor-grabbing"
          title="拖拽排序"
        >
          <Icon name="i-lucide:grip-vertical" :size="15" />
        </span>
        <button
          type="button"
          class="node-action-btn"
          title="上移"
          :disabled="index === 0"
          @click.stop="canvas.moveNode(node.id, -1)"
        >
          <Icon name="i-lucide:arrow-up" :size="15" />
        </button>
        <button
          type="button"
          class="node-action-btn"
          title="下移"
          :disabled="index === siblingCount - 1"
          @click.stop="canvas.moveNode(node.id, 1)"
        >
          <Icon name="i-lucide:arrow-down" :size="15" />
        </button>
        <button
          type="button"
          class="node-action-btn"
          title="创建副本 (Ctrl+D)"
          @click.stop="canvas.duplicateNode(node.id)"
        >
          <Icon name="i-lucide:copy" :size="15" />
        </button>
        <button
          type="button"
          class="node-action-btn text-error!"
          title="删除 (Delete)"
          @click.stop="canvas.removeNode(node.id)"
        >
          <Icon name="i-lucide:trash-2" :size="15" />
        </button>
      </div>

      <!-- 隐藏 / 公式 / 错误 / 选中标识（停靠在卡片左上外侧，与右侧操作栏齐平） -->
      <div
        v-if="
          !isDraggingSelf &&
          (node.state?.hidden || node.formula || hasError || isSelected)
        "
        class="node-status-badges pointer-events-none absolute bottom-[calc(100%+6px)] left-0 z-20 max-w-[max(0px,calc(100%-168px))] flex items-center gap-4"
      >
        <span
          v-if="isSelected"
          class="truncate rounded-5 bg-primary px-7 py-2 text-11px text-white font-500 leading-16px"
        >
          {{ widgetModule.label }}
          <template v-if="node.name && effectiveSpan >= 12">
            · {{ node.name }}
          </template>
          <template v-if="viewport !== 'mobile' && effectiveSpan < 24">
            · {{ spanFractionMap[effectiveSpan] }}
          </template>
        </span>
        <span
          v-if="node.formula"
          class="shrink-0 rounded-5 bg-primary/14 px-6 py-2 text-11px text-primary font-600 leading-16px font-mono"
        >
          fx
        </span>
        <span
          v-if="node.state?.hidden"
          class="shrink-0 rounded-5 bg-muted px-7 py-2 text-11px text-secondary leading-16px"
        >
          默认隐藏
        </span>
        <span
          v-if="hasError"
          class="shrink-0 rounded-5 bg-error px-7 py-2 text-11px text-white leading-16px"
        >
          配置有误
        </span>
      </div>

      <!-- 1. 容器类控件（通过独立插件模块动态渲染 + 默认插槽递归挂载子节点） -->
      <component
        :is="widgetModule.designComponent"
        v-if="
          widgetModule.category === 'container' && widgetModule.designComponent
        "
        :node="node"
        :viewport="viewport"
        :form-config="formConfig"
        :is-selected="isSelected"
        :is-dragging-any="isDraggingAny"
        :is-drop-inside="isDropInside"
        :is-invalid-drop-inside="isInvalidDropInside"
        :is-editing-label="isEditingLabel"
        :draft-label="draftLabel"
        :set-dropzone-el="setDropzoneEl"
        @update:draft-label="draftLabel = $event"
        @start-label-edit="startLabelEdit"
        @commit-label-edit="commitLabelEdit"
        @cancel-label-edit="cancelLabelEdit"
        @quick-add-column="handleQuickAddColumn"
      >
        <CanvasNode
          v-for="(child, childIdx) in node.children ?? []"
          :key="child.id"
          :node="child"
          :index="childIdx"
          :sibling-count="node.children?.length ?? 0"
          :form-config="childFormConfig"
          :viewport="viewport"
          :parent-id="node.id"
          :depth="depth + 1"
          :ancestor-dragging="isDraggingSelf || ancestorDragging"
          :in-subform="node.type === 'subform'"
        />
      </component>

      <!-- 2. 纯展示类控件（动态渲染） -->
      <component
        :is="widgetModule.render"
        v-else-if="widgetModule.category === 'display' && widgetModule.render"
        mode="design"
        :node="node"
        :size="formConfig.size"
        :is-editing-label="isEditingLabel"
        :draft-label="draftLabel"
        @update:draft-label="draftLabel = $event"
        @start-label-edit="startLabelEdit"
        @commit-label-edit="commitLabelEdit"
        @cancel-label-edit="cancelLabelEdit"
      />

      <!-- 3. 常规数据表单控件（统一 FormItem 壳 + 动态控件渲染） -->
      <a-form-item
        v-else
        class="mb-0!"
        :layout="isVerticalLayout ? 'vertical' : 'horizontal'"
        :required="Boolean(node.validation?.required)"
        :extra="node.description || undefined"
        :colon="isVerticalLayout ? false : formConfig.colon"
        :label-col="
          isVerticalLayout
            ? undefined
            : {
                style: {
                  width: `${node.layout.labelWidth ?? formConfig.labelWidth}px`,
                  maxWidth: '48%',
                },
              }
        "
      >
        <template v-if="!node.layout.labelHidden" #label>
          <input
            v-if="isEditingLabel"
            ref="labelInputRef"
            v-model="draftLabel"
            type="text"
            data-inline-editor
            class="inline-label-input max-w-full text-inherit"
            :class="isVerticalLayout ? 'w-160' : 'w-full min-w-52'"
            @pointerdown.stop
            @click.stop
            @dblclick.stop
            @keydown.enter.prevent="commitLabelEdit"
            @keydown.esc.prevent="cancelLabelEdit"
            @blur="commitLabelEdit"
          />
          <span v-else class="inline-flex min-w-0 items-center gap-4">
            <span class="truncate" @dblclick.stop="startLabelEdit">
              {{ node.label || '未命名字段' }}
            </span>
            <Icon
              v-if="node.tooltip"
              name="i-lucide:circle-help"
              :size="13"
              class="shrink-0 text-muted"
              :title="node.tooltip"
            />
          </span>
        </template>
        <component
          :is="widgetModule.render"
          mode="design"
          :node="node"
          :size="formConfig.size"
        />
      </a-form-item>

      <!-- 右侧拖拽调宽手柄（选中且非移动端可见，自动吸附至 24 栅格标准列宽） -->
      <div
        v-if="showSpanResizer"
        data-span-resizer
        class="span-resizer"
        :class="{ 'is-active': isResizingSelf }"
        title="向右/向左拖拽调整栅格宽度"
        @pointerdown.stop.prevent="startSpanResize"
        @click.stop
      >
        <span class="span-resizer-pill" />
        <span
          v-if="isResizingSelf"
          class="pointer-events-none absolute -top-28 right-0 z-40 whitespace-nowrap rounded-5 bg-primary px-7 py-2 text-11px text-white font-500 tabular-nums shadow-sm"
        >
          {{ effectiveSpan }} / 24 · {{ spanFractionMap[effectiveSpan] }}
        </span>
      </div>
    </div>

    <!-- 拖拽插入指示线（后） -->
    <div
      v-if="isDropAfter"
      class="pointer-events-none absolute z-30 rounded-full bg-primary"
      :class="
        isHorizontalDrop
          ? 'drop-indicator-y -right-1 top-0 bottom-0 w-2'
          : 'drop-indicator-x -bottom-10 h-2'
      "
      :style="isHorizontalDrop ? undefined : horizontalDropLineStyle"
    />
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import { useDraggable, useDroppable } from '@dnd-kit/vue'
import { Icon } from '@/components/icon'
import type {
  ApprovalFormFieldType,
  FormGridSpan,
  FormLayoutConfig,
  FormNodeSchema,
} from '@/components/approval-designer'
import { useFormDesignerCanvas } from '../../context'
import {
  createContainerCollisionDetector,
  createNodeCollisionDetector,
} from '../../dnd'
import type { FormDndDragData, FormDndDropData } from '../../dnd'
import { getWidgetModule } from '../../widgets'
import type { DesignerViewport } from '../../useFormDesigner'

defineOptions({ name: 'CanvasNode' })

const ALLOWED_SPANS: readonly FormGridSpan[] = [6, 8, 12, 16, 18, 24]

const spanFractionMap: Record<FormGridSpan, string> = {
  6: '1/4',
  8: '1/3',
  12: '1/2',
  16: '2/3',
  18: '3/4',
  24: '整行',
}

const props = withDefaults(
  defineProps<{
    node: FormNodeSchema
    index: number
    siblingCount: number
    formConfig: FormLayoutConfig
    viewport: DesignerViewport
    /**
     * @desc 所属父容器 ID（null 表示根画布顶层节点）
     * @default null
     */
    parentId?: string | null
    inSubform?: boolean
    depth?: number
    ancestorDragging?: boolean
  }>(),
  {
    parentId: null,
    inSubform: false,
    depth: 0,
    ancestorDragging: false,
  }
)

const canvas = useFormDesignerCanvas()
const widgetModule = computed(() => getWidgetModule(props.node.type))
const nodeRef = useTemplateRef<HTMLElement>('nodeRef')
const cardRef = useTemplateRef<HTMLElement>('cardRef')
const dropzoneEl = shallowRef<HTMLElement | null>(null)
const labelInputRef = useTemplateRef<HTMLInputElement>('labelInputRef')
const draftLabel = shallowRef('')

function setDropzoneEl(el: HTMLElement | null) {
  dropzoneEl.value = el
}

const isSelected = computed(() => canvas.selectedId.value === props.node.id)
const hasError = computed(() => canvas.errorNodeIds.value.has(props.node.id))
const isDraggingAny = computed(() => canvas.dragSource.value !== null)
const isDraggingSelf = computed(
  () =>
    canvas.dragSource.value?.kind === 'node' &&
    canvas.dragSource.value.nodeId === props.node.id
)
const isDropBefore = computed(
  () =>
    canvas.dropTarget.value?.targetId === props.node.id &&
    canvas.dropTarget.value.position === 'before'
)
const isDropAfter = computed(
  () =>
    canvas.dropTarget.value?.targetId === props.node.id &&
    canvas.dropTarget.value.position === 'after'
)
const isDropInside = computed(
  () =>
    canvas.dropTarget.value?.targetId === props.node.id &&
    canvas.dropTarget.value.position === 'inside'
)
const isDropTarget = computed(
  () =>
    (isDropBefore.value || isDropAfter.value) && !canvas.dropTarget.value?.noop
)
const isDashedActive = computed(
  () =>
    isSelected.value ||
    isDraggingSelf.value ||
    isResizingSelf.value ||
    isDropTarget.value
)
const isInvalidDropInside = computed(
  () => canvas.invalidDropContainerId.value === props.node.id
)
const isResizingSelf = computed(
  () => canvas.resizingNodeId.value === props.node.id
)
const isEditingLabel = computed(
  () => canvas.editingNodeId.value === props.node.id
)

const effectiveSpan = computed<FormGridSpan>(() => {
  if (props.viewport === 'mobile') return 24
  return props.node.layout.span
})

const halfGutter = computed(() => props.formConfig.gutter / 2)

const nodePadX = computed(() => {
  if (props.viewport === 'mobile') return 0
  return props.inSubform ? 4 : halfGutter.value
})

const nodeGridStyle = computed(() => {
  if (props.viewport === 'mobile') {
    return { gridColumn: '1 / -1' }
  }
  return {
    gridColumn: `span ${effectiveSpan.value} / span ${effectiveSpan.value}`,
    paddingInline: `${nodePadX.value}px`,
  }
})

const horizontalDropLineStyle = computed(() => ({
  left: `${nodePadX.value}px`,
  right: `${nodePadX.value}px`,
}))

const showSpanResizer = computed(
  () =>
    isSelected.value &&
    !isDraggingAny.value &&
    props.viewport !== 'mobile' &&
    !isEditingLabel.value
)

const isHorizontalDrop = computed(
  () =>
    props.viewport !== 'mobile' && (props.inSubform || effectiveSpan.value < 24)
)

const isVerticalLayout = computed(
  () =>
    props.inSubform ||
    props.viewport === 'mobile' ||
    props.formConfig.layout === 'vertical'
)

const childFormConfig = computed<FormLayoutConfig>(() =>
  props.node.type === 'subform'
    ? { ...props.formConfig, layout: 'vertical' }
    : props.formConfig
)

const cardClass = computed(() => {
  if (isDraggingSelf.value) {
    return 'border-transparent bg-primary/6'
  }
  if (isDropTarget.value) {
    // 虚线边框由 node-dashed-border 层统一绘制，卡片只负责底色
    return 'border-transparent bg-primary/6'
  }
  if (isSelected.value || isResizingSelf.value) {
    return 'border-transparent bg-primary/4'
  }
  if (hasError.value) {
    return 'border-solid border-error/70 bg-error/3 hover:border-error'
  }
  if (props.node.type === 'section') {
    const borderClass =
      props.node.componentProps.bordered === false
        ? 'border-transparent bg-fill/35'
        : 'border-solid border-secondary bg-container'
    return isDraggingAny.value
      ? borderClass
      : `${borderClass} hover:border-transparent`
  }
  if (props.node.type === 'subform') {
    return isDraggingAny.value
      ? 'border-solid border-secondary bg-container'
      : 'border-solid border-secondary bg-container hover:border-transparent'
  }
  return isDraggingAny.value
    ? 'border-transparent bg-transparent'
    : 'border-transparent bg-transparent hover:bg-hover/45'
})

/* ==================== @dnd-kit/vue 节点与容器注册 ==================== */

const isDropDisabled = computed(
  () => props.ancestorDragging || isDraggingSelf.value
)

const nodeCollisionDetector = computed(() =>
  createNodeCollisionDetector(props.depth)
)

const containerCollisionDetector = computed(() =>
  createContainerCollisionDetector(props.depth)
)

useDraggable<FormDndDragData>({
  id: computed(() => `node:${props.node.id}`),
  type: 'canvas-node',
  element: cardRef,
  disabled: computed(
    () => isEditingLabel.value || canvas.resizingNodeId.value !== null
  ),
  data: computed(() => ({
    kind: 'node',
    node: props.node,
    parentId: props.parentId,
    horizontal: isHorizontalDrop.value,
  })),
})

useDroppable<FormDndDropData>({
  id: computed(() => `drop-node:${props.node.id}`),
  type: 'canvas-node',
  element: nodeRef,
  disabled: isDropDisabled,
  collisionDetector: nodeCollisionDetector,
  data: computed(() => ({
    kind: 'node',
    nodeId: props.node.id,
    parentId: props.parentId,
    horizontal: isHorizontalDrop.value,
  })),
})

if (widgetModule.value.capabilities.children) {
  useDroppable<FormDndDropData>({
    id: computed(() => `drop-container:${props.node.id}`),
    type: 'canvas-container',
    element: dropzoneEl,
    disabled: isDropDisabled,
    collisionDetector: containerCollisionDetector,
    data: computed(() => ({
      kind: 'container',
      containerId: props.node.id,
    })),
  })
}

function handleQuickAddColumn(type: ApprovalFormFieldType, label?: string) {
  canvas.quickAddColumn(props.node.id, type, label)
}

/* ==================== 双击行内编辑标题 ==================== */

watch(isEditingLabel, (editing) => {
  if (!editing) return
  draftLabel.value = props.node.label
  nextTick(() => {
    labelInputRef.value?.focus()
    labelInputRef.value?.select()
  })
})

function startLabelEdit() {
  if (isDraggingAny.value) return
  canvas.selectNode(props.node.id)
  canvas.setEditingNodeId(props.node.id)
}

function commitLabelEdit() {
  if (!isEditingLabel.value) return
  const trimmed = draftLabel.value.trim()
  canvas.setEditingNodeId(null)
  if (
    (trimmed || props.node.type === 'divider') &&
    trimmed !== props.node.label
  ) {
    canvas.renameNode(props.node.id, trimmed)
  }
}

function cancelLabelEdit() {
  if (!isEditingLabel.value) return
  canvas.setEditingNodeId(null)
}

/* ==================== 右边缘拖拽调宽（24 栅格吸附） ==================== */

let resizeGridLeft = 0
let resizeGridWidth = 0
let resizeNodeLeft = 0
let resizePointerId = -1
let prevResizeCursor = ''
let prevResizeUserSelect = ''

function snapGridSpan(raw: number): FormGridSpan {
  let best: FormGridSpan = ALLOWED_SPANS[0]
  let bestDiff = Math.abs(raw - best)
  for (const candidate of ALLOWED_SPANS) {
    const diff = Math.abs(raw - candidate)
    if (diff < bestDiff) {
      bestDiff = diff
      best = candidate
    }
  }
  return best
}

function handleSpanResizeMove(event: PointerEvent) {
  if (event.pointerId !== resizePointerId || resizeGridWidth <= 0) return
  const relativeWidth = Math.max(
    0,
    event.clientX - Math.max(resizeGridLeft, resizeNodeLeft)
  )
  const rawSpan = (relativeWidth / resizeGridWidth) * 24
  const snapped = snapGridSpan(rawSpan)
  if (snapped !== props.node.layout.span) {
    canvas.setNodeSpan(props.node.id, snapped)
  }
}

function stopSpanResize() {
  if (resizePointerId === -1) return
  resizePointerId = -1
  window.removeEventListener('pointermove', handleSpanResizeMove)
  window.removeEventListener('pointerup', stopSpanResize)
  window.removeEventListener('pointercancel', stopSpanResize)
  window.removeEventListener('blur', stopSpanResize)
  document.documentElement.style.cursor = prevResizeCursor
  document.documentElement.style.userSelect = prevResizeUserSelect
  if (canvas.resizingNodeId.value === props.node.id) {
    canvas.setResizingNodeId(null)
  }
}

function startSpanResize(event: PointerEvent) {
  if (event.button !== 0 || !cardRef.value) return
  const gridEl = cardRef.value.closest<HTMLElement>('.grid-cols-24')
  const nodeEl = cardRef.value.closest<HTMLElement>('.canvas-node')
  if (!gridEl || !nodeEl) return

  const gridRect = gridEl.getBoundingClientRect()
  const nodeRect = nodeEl.getBoundingClientRect()
  if (gridRect.width <= 0) return

  resizeGridLeft = gridRect.left
  resizeGridWidth = gridRect.width
  resizeNodeLeft = nodeRect.left
  resizePointerId = event.pointerId
  prevResizeCursor = document.documentElement.style.cursor
  prevResizeUserSelect = document.documentElement.style.userSelect
  document.documentElement.style.cursor = 'col-resize'
  document.documentElement.style.userSelect = 'none'
  canvas.setResizingNodeId(props.node.id)

  window.addEventListener('pointermove', handleSpanResizeMove)
  window.addEventListener('pointerup', stopSpanResize)
  window.addEventListener('pointercancel', stopSpanResize)
  window.addEventListener('blur', stopSpanResize)
}

onBeforeUnmount(() => {
  stopSpanResize()
})
</script>

<style scoped>
.canvas-node.is-dragging
  > .node-card
  > :not(.node-dashed-border, .node-status-badges, .node-action-bar) {
  opacity: 0.35;
}

.canvas-node:not(.is-drag-active)
  > .node-card:hover:not(:has(.canvas-node:hover))
  > .node-dashed-border {
  opacity: 1;
}

.canvas-node:not(.is-drag-active, .is-resizing)
  > .node-card:hover:not(:has(.canvas-node:hover))
  > .node-action-bar {
  pointer-events: auto;
  opacity: 1;
}

.canvas-node.is-hidden-field > .node-card {
  border-style: dashed;
  opacity: 0.65;
}

.inline-label-input {
  height: 22px;
  padding: 0 5px;
  line-height: 20px;
  outline: none;
  background-color: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-color-primary));
  border-radius: 4px;
  box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 14%);
}

.span-resizer {
  position: absolute;
  top: 50%;
  right: -6px;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  height: 36px;
  touch-action: none;
  cursor: col-resize;
  transform: translateY(-50%);
}

.span-resizer-pill {
  width: 4px;
  height: 22px;
  background-color: rgb(var(--w-color-primary) / 55%);
  border-radius: 999px;
  transition:
    background-color 0.14s ease,
    height 0.14s ease,
    width 0.14s ease;
}

.span-resizer:hover .span-resizer-pill,
.span-resizer.is-active .span-resizer-pill {
  width: 5px;
  height: 28px;
  background-color: rgb(var(--w-color-primary));
}

.drop-indicator-x::before,
.drop-indicator-x::after,
.drop-indicator-y::before,
.drop-indicator-y::after {
  position: absolute;
  width: 8px;
  height: 8px;
  content: '';
  background: rgb(var(--w-color-primary));
  border-radius: 999px;
  box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 18%);
}

.drop-indicator-x::before,
.drop-indicator-x::after {
  top: -3px;
}

.drop-indicator-x::before {
  left: 0;
}

.drop-indicator-x::after {
  right: 0;
}

.drop-indicator-y::before,
.drop-indicator-y::after {
  left: -3px;
}

.drop-indicator-y::before {
  top: 0;
}

.drop-indicator-y::after {
  bottom: 0;
}

.node-action-bar {
  box-shadow:
    0 2px 10px rgb(15 23 42 / 12%),
    0 0 2px rgb(15 23 42 / 6%);
}

:global([data-theme='dark']) .node-action-bar {
  box-shadow:
    0 2px 14px rgb(0 0 0 / 60%),
    0 0 4px rgb(148 163 184 / 16%);
}

.node-action-bar::after {
  position: absolute;
  top: 100%;
  right: 0;
  left: 0;
  height: 6px;
  content: '';
}

.node-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.node-action-btn:hover:not(:disabled) {
  color: rgb(var(--w-color-primary));
  background: rgb(var(--w-bg-hover));
}

.node-action-btn:disabled {
  cursor: not-allowed;
  opacity: 0.35;
}
</style>
