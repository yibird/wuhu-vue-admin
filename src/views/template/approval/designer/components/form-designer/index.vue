<template>
  <div class="h-full min-h-0">
    <DragDropProvider
      :sensors="FORM_DND_SENSORS"
      :plugins="FORM_DND_PLUGINS"
      @drag-start="handleDndStart"
      @drag-over="handleDndOver"
      @drag-move="handleDndMove"
      @drag-end="handleDndEnd"
    >
      <section
        ref="shellRef"
        class="form-designer-shell relative grid h-full min-h-0 overflow-hidden rounded-10 b-1-secondary bg-container"
        :class="{
          'select-none cursor-col-resize': resizingSide !== null,
          'is-compact': isCompact,
        }"
        :style="shellGridStyle"
      >
        <!-- 紧凑模式：侧栏浮层打开时的点击遮罩 -->
        <div
          v-if="isCompact && (leftPanelOpen || rightPanelOpen)"
          class="compact-backdrop absolute inset-0 z-20 bg-black/25"
          @click="closeCompactPanels"
        />

        <!-- 左侧：组件库 / 表单项 / 业务套件 -->
        <div
          class="designer-side designer-side--left relative min-h-0"
          :class="{ 'is-open': !isCompact || leftPanelOpen }"
        >
          <PaletteSidebar
            class="h-full"
            :fields="formSchema.fields"
            :selected-id="selectedId"
            :error-node-ids="errorNodeIds"
            @add="handlePaletteAdd"
            @select="scrollToNode"
            @move="moveNodeStep"
            @remove="removeNode"
            @append-kit="handleAppendKit"
          />
          <div
            class="panel-resizer panel-resizer-right"
            :class="{ 'is-active': resizingSide === 'left' }"
            title="拖拽调整宽度（双击重置）"
            @pointerdown="startResize('left', $event)"
            @dblclick="resetSideWidth('left')"
          />
        </div>

        <!-- 中间：工具栏 + 24 栅格可视化设计画布 + 状态栏（全屏时仅该区域挂载到 body 铺满视口，外层占位保持三栏栅格不变） -->
        <div ref="canvasSlotRef" class="min-h-0 min-w-0">
          <Teleport to="body" :disabled="!isFullscreen">
            <div
              ref="canvasColumnRef"
              class="form-canvas-column min-h-0 flex flex-col overflow-hidden bg-container"
              :class="isFullscreen ? 'is-fullscreen' : 'h-full'"
            >
              <!-- 顶部工作台工具栏 -->
              <header
                class="form-designer-toolbar flex-none b-b-1-secondary bg-container px-12 py-8"
              >
                <!-- 左侧历史、清空与缩放 -->
                <div class="toolbar-left flex items-center gap-2">
                  <a-button
                    v-if="isCompact"
                    type="text"
                    :title="leftPanelOpen ? '收起组件库' : '展开组件库'"
                    @click="toggleLeftPanel"
                  >
                    <template #icon>
                      <Icon name="i-lucide:panel-left" :size="16" />
                    </template>
                  </a-button>
                  <a-button
                    type="text"
                    :disabled="!canUndo"
                    :title="
                      canUndo
                        ? `撤销 (Ctrl+Z · 可撤销 ${undoCount} 步)`
                        : '撤销 (Ctrl+Z)'
                    "
                    @click="undo"
                  >
                    <template #icon>
                      <Icon name="i-lucide:undo-2" :size="16" />
                    </template>
                  </a-button>
                  <a-button
                    type="text"
                    :disabled="!canRedo"
                    :title="
                      canRedo
                        ? `重做 (Ctrl+Shift+Z · 可重做 ${redoCount} 步)`
                        : '重做 (Ctrl+Shift+Z)'
                    "
                    @click="redo"
                  >
                    <template #icon>
                      <Icon name="i-lucide:redo-2" :size="16" />
                    </template>
                  </a-button>

                  <a-popconfirm
                    v-if="formSchema.fields.length > 0"
                    title="确定清空画布吗？"
                    ok-text="清空"
                    cancel-text="取消"
                    @confirm="handleClearForm"
                  >
                    <a-button danger type="text" title="清空画布">
                      <template #icon>
                        <Icon name="i-lucide:eraser" :size="16" />
                      </template>
                    </a-button>
                  </a-popconfirm>

                  <span class="mx-3 h-18 w-1px bg-border" />

                  <a-button
                    type="text"
                    title="缩小 (Ctrl+滚轮)"
                    @click="zoomOut"
                  >
                    <template #icon>
                      <Icon name="i-lucide:minus" :size="15" />
                    </template>
                  </a-button>
                  <button
                    type="button"
                    class="h-28 w-44 cursor-pointer rounded-6 border-0 bg-transparent p-0 text-center text-12px text-secondary tabular-nums transition-colors hover:(bg-hover text-main)"
                    title="点击重置为 100%"
                    @click="resetZoom"
                  >
                    {{ zoomLabel }}
                  </button>
                  <a-button
                    type="text"
                    title="放大 (Ctrl+滚轮)"
                    @click="zoomIn"
                  >
                    <template #icon>
                      <Icon name="i-lucide:plus" :size="15" />
                    </template>
                  </a-button>
                  <a-button
                    type="text"
                    :title="fullscreenIntended ? '退出全屏 (Esc)' : '全屏'"
                    @click="toggleFullscreen"
                  >
                    <template #icon>
                      <Icon
                        :name="
                          fullscreenIntended
                            ? 'i-lucide:minimize-2'
                            : 'i-lucide:maximize-2'
                        "
                        :size="15"
                      />
                    </template>
                  </a-button>
                </div>

                <!-- 中间设备画布尺寸切换 -->
                <div class="toolbar-center flex items-center justify-center">
                  <a-segmented
                    v-model:value="viewport"
                    :options="viewportOptions"
                  />
                </div>

                <!-- 右侧核心操作 -->
                <div class="toolbar-right flex items-center gap-8">
                  <a-button
                    v-if="isCompact"
                    type="text"
                    :title="rightPanelOpen ? '收起属性面板' : '展开属性面板'"
                    @click="toggleRightPanel"
                  >
                    <template #icon>
                      <Icon name="i-lucide:panel-right" :size="16" />
                    </template>
                  </a-button>

                  <a-button @click="emits('open-schema')">
                    <template #icon>
                      <Icon name="i-lucide:braces" :size="15" />
                    </template>
                    <span class="toolbar-btn-label">Schema</span>
                  </a-button>

                  <a-button @click="openPreview(formSchema)">
                    <template #icon>
                      <Icon name="i-lucide:eye" :size="15" />
                    </template>
                    <span class="toolbar-btn-label">预览</span>
                  </a-button>

                  <a-button type="primary" @click="aiDrawerOpen = true">
                    <template #icon>
                      <Icon name="i-lucide:sparkles" :size="15" />
                    </template>
                    <span class="toolbar-btn-label">AI 生成表单</span>
                  </a-button>
                </div>
              </header>

              <!-- 自定义画布尺寸条（独立成行，不挤压主工具栏） -->
              <div
                v-if="viewport === 'custom'"
                class="flex flex-none flex-wrap items-center justify-center gap-8 b-b-1-secondary bg-secondary/45 px-12 py-6"
              >
                <span class="text-12px text-secondary">自定义画布尺寸</span>
                <a-input-number
                  v-model:value="customWidth"
                  :min="320"
                  :max="1600"
                  :step="10"
                  prefix="宽"
                  class="w-108"
                  placeholder="宽度"
                />
                <span class="text-12px text-muted">×</span>
                <a-input-number
                  v-model:value="customHeight"
                  :min="320"
                  :max="2000"
                  :step="10"
                  prefix="高"
                  class="w-108"
                  placeholder="高度"
                />
                <span class="text-12px text-muted">px</span>
              </div>

              <!-- 画布视口（外层背景固定不滚动，滚动条位于白色表单区域内部；支持 Ctrl+滚轮缩放） -->
              <div
                ref="canvasViewportRef"
                class="form-canvas-viewport relative min-h-0 flex flex-1 flex-col p-18"
                :class="[
                  zoom > 1
                    ? 'overflow-auto'
                    : 'overflow-x-auto overflow-y-hidden',
                  { 'is-dragging-palette': dragSource?.kind === 'palette' },
                ]"
                @click.self="handleCanvasBackgroundClick"
                @wheel="handleCanvasWheel"
              >
                <CanvasDropArea
                  class="mx-auto min-h-0 w-full flex flex-col origin-top transition-[max-width,transform] duration-200"
                  :class="[
                    canvasStageClass,
                    { 'is-drop-root': dropTarget?.viaRoot },
                  ]"
                  :style="{
                    maxWidth: canvasMaxWidth,
                    transform: zoom === 1 ? undefined : `scale(${zoom})`,
                  }"
                  @click.self="handleCanvasBackgroundClick"
                >
                  <DeviceFrame
                    :mode="viewport"
                    :title="formTitle"
                    :body-class="canvasBodyClass"
                    :custom-height="effectiveCustomHeight"
                    :grow-height="viewport === 'desktop'"
                    scrollable-screen
                    @background-click="handleCanvasBackgroundClick"
                    @background-contextmenu="openCanvasContextMenu"
                  >
                    <!-- 空状态引导（含 AI 生成 + 1 键常用模板） -->
                    <div
                      v-if="formSchema.fields.length === 0"
                      class="form-empty-state flex-1"
                      @click="handleCanvasBackgroundClick"
                    >
                      <span
                        class="size-48 flex items-center justify-center rounded-12 bg-primary/10 text-primary"
                      >
                        <Icon name="i-lucide:layout-template" :size="24" />
                      </span>
                      <strong class="mt-10 text-14px text-main font-700">
                        拖拽左侧组件到这里，开始构建表单
                      </strong>
                      <p class="m-0 mt-5 text-12px text-secondary">
                        支持 24
                        栅格拖拽调宽、双击改标题、分组区块、明细子表与条件联动
                      </p>
                      <div class="mt-14 flex items-center gap-10">
                        <a-button type="primary" @click="aiDrawerOpen = true">
                          <template #icon>
                            <Icon name="i-lucide:sparkles" :size="14" />
                          </template>
                          AI 生成表单 Schema
                        </a-button>
                      </div>
                      <div
                        class="mt-16 flex flex-wrap items-center justify-center gap-8"
                      >
                        <span class="text-11px text-muted">快速套用模板：</span>
                        <button
                          v-for="preset in quickStartTemplates"
                          :key="preset.id"
                          type="button"
                          class="inline-flex cursor-pointer items-center gap-5 rounded-6 b-1-secondary bg-container px-10 py-5 text-12px text-regular transition-colors hover:(border-primary/50 bg-primary/6 text-primary)"
                          @click.stop="handleApplyTemplate(preset)"
                        >
                          <Icon
                            :name="preset.icon"
                            :size="13"
                            class="text-primary"
                          />
                          <span>{{ preset.title }}</span>
                        </button>
                      </div>
                    </div>

                    <!-- 24 栅格表单画布 + 调宽辅助列轨 + 提交按钮预览 -->
                    <template v-else>
                      <div
                        class="relative flex-1"
                        @click.self="handleCanvasBackgroundClick"
                      >
                        <!-- 拖拽调宽时显现的 24 列辅助参考线 -->
                        <div
                          v-if="
                            resizingNodeId !== null &&
                            effectiveNodeViewport !== 'mobile'
                          "
                          class="pointer-events-none absolute inset-y-0 z-0 grid grid-cols-24"
                          :style="{
                            left: `${-formSchema.config.gutter / 2}px`,
                            right: `${-formSchema.config.gutter / 2}px`,
                          }"
                          aria-hidden="true"
                        >
                          <div v-for="col in 24" :key="col" class="h-full px-2">
                            <div class="h-full rounded-2 bg-primary/6" />
                          </div>
                        </div>

                        <a-form
                          :layout="
                            isCompactViewport
                              ? 'vertical'
                              : formSchema.config.layout
                          "
                          :label-align="
                            toFormLabelAlign(formSchema.config.labelAlign)
                          "
                          :colon="formSchema.config.colon"
                          :size="formSchema.config.size"
                          :label-col="
                            isCompactViewport ||
                            formSchema.config.layout === 'vertical'
                              ? undefined
                              : {
                                  style: {
                                    width: `${formSchema.config.labelWidth}px`,
                                  },
                                }
                          "
                          class="relative z-1 grid items-start"
                          :class="
                            isCompactViewport ? 'grid-cols-1' : 'grid-cols-24'
                          "
                          :style="
                            isCompactViewport
                              ? { rowGap: '16px' }
                              : {
                                  marginInline: `${-formSchema.config.gutter / 2}px`,
                                  rowGap: '18px',
                                }
                          "
                        >
                          <CanvasNode
                            v-for="(node, idx) in formSchema.fields"
                            :key="node.id"
                            :node="node"
                            :index="idx"
                            :sibling-count="formSchema.fields.length"
                            :form-config="formSchema.config"
                            :viewport="effectiveNodeViewport"
                          />
                        </a-form>
                      </div>

                      <!-- 可选提交按钮区（由表单全局配置开启后展示） -->
                      <div
                        v-if="formSchema.config.showSubmitButton"
                        class="mt-20 flex flex-none cursor-pointer items-center gap-8 b-t-1-secondary pt-14 transition-opacity hover:opacity-85"
                        :class="submitBarClass"
                        title="点击在右侧全局配置中调整提交按钮"
                        @click.stop="handleCanvasBackgroundClick"
                      >
                        <a-button
                          v-if="formSchema.config.showResetButton"
                          class="pointer-events-none"
                          :class="{ 'flex-1': isSubmitBlock }"
                          :size="formSchema.config.size"
                        >
                          {{ formSchema.config.resetText || '重置' }}
                        </a-button>
                        <a-button
                          type="primary"
                          class="pointer-events-none"
                          :class="{ 'flex-1': isSubmitBlock }"
                          :block="
                            isSubmitBlock && !formSchema.config.showResetButton
                          "
                          :size="formSchema.config.size"
                        >
                          {{ formSchema.config.submitText || '提交审批' }}
                        </a-button>
                      </div>
                    </template>
                  </DeviceFrame>
                </CanvasDropArea>
              </div>

              <!-- 底部精简状态栏（校验定位 + 统计 + 快捷键指南） -->
              <footer
                class="flex h-32 flex-none items-center justify-between gap-10 b-t-1-secondary bg-container px-12 text-11px text-secondary"
              >
                <div class="min-w-0 flex items-center gap-10">
                  <button
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-4 rounded-5 border-0 px-7 py-2 text-11px font-500 transition-colors"
                    :class="
                      errorIssues.length > 0
                        ? 'bg-error/10 text-error hover:bg-error/16'
                        : validationIssues.length > 0
                          ? 'bg-warning/10 text-warning hover:bg-warning/16'
                          : 'bg-success/10 text-success hover:bg-success/16'
                    "
                    @click="handleStatusIssueClick"
                  >
                    <Icon
                      :name="
                        errorIssues.length > 0
                          ? 'i-lucide:alert-circle'
                          : validationIssues.length > 0
                            ? 'i-lucide:alert-triangle'
                            : 'i-lucide:check-circle-2'
                      "
                      :size="12"
                    />
                    <span>
                      {{
                        errorIssues.length > 0
                          ? `${errorIssues.length} 项配置异常`
                          : validationIssues.length > 0
                            ? `${validationIssues.length} 条优化建议`
                            : '表单校验通过'
                      }}
                    </span>
                  </button>

                  <span class="truncate text-muted tabular-nums">
                    共 {{ allNodes.length }} 个组件 ·
                    {{ formSchema.rules?.length ?? 0 }} 条联动
                  </span>
                </div>

                <div class="flex shrink-0 items-center gap-10">
                  <span class="hidden text-muted xl:inline">
                    双击改标题 · 拖右边缘调宽 · 右键菜单
                  </span>

                  <a-popover
                    trigger="click"
                    placement="topRight"
                    title="快捷键与操作指南"
                  >
                    <template #content>
                      <div class="w-248 flex flex-col gap-6 text-12px">
                        <div
                          v-for="item in SHORTCUT_GUIDE"
                          :key="item.keys"
                          class="flex items-center justify-between gap-12"
                        >
                          <span class="text-secondary">{{ item.label }}</span>
                          <kbd
                            class="rounded-4 b-1-secondary bg-fill px-6 py-1 text-11px text-main font-mono"
                          >
                            {{ item.keys }}
                          </kbd>
                        </div>
                      </div>
                    </template>
                    <button
                      type="button"
                      class="inline-flex cursor-pointer items-center gap-4 rounded-5 border-0 bg-transparent px-6 py-2 text-11px text-secondary transition-colors hover:(bg-hover text-main)"
                    >
                      <Icon name="i-lucide:keyboard" :size="12" />
                      <span>快捷键</span>
                    </button>
                  </a-popover>
                </div>
              </footer>
            </div>
          </Teleport>
        </div>

        <!-- 右侧：属性 / 校验与布局 / 联动规则 / 表单全局配置 -->
        <div
          class="designer-side designer-side--right relative min-h-0"
          :class="{ 'is-open': !isCompact || rightPanelOpen }"
        >
          <div
            class="panel-resizer panel-resizer-left"
            :class="{ 'is-active': resizingSide === 'right' }"
            title="拖拽调整宽度（双击重置）"
            @pointerdown="startResize('right', $event)"
            @dblclick="resetSideWidth('right')"
          />
          <InspectorPanel
            class="h-full"
            :selected-node="selectedNode"
            :form-schema="formSchema"
            :form-config="formSchema.config"
            :all-nodes="allNodes"
            :data-nodes="dataNodes"
            :rules="formSchema.rules ?? []"
            :validation-issues="validationIssues"
            :in-subform="isSelectedInSubform"
            @select-node="scrollToNode"
            @update-node="updateNode"
            @update-config="updateFormConfig"
            @apply-uniform-span="handleApplyUniformSpan"
            @add-rule="addLinkageRule"
            @update-rule="updateLinkageRule"
            @remove-rule="removeLinkageRule"
          />
        </div>

        <!-- 单例画布节点右键菜单（挂载到 body，缩放与全屏下精确定位） -->
        <Teleport to="body">
          <a-dropdown
            v-model:open="contextMenuOpen"
            :menu="{ items: contextMenuItems }"
            :trigger="['click']"
            placement="bottomLeft"
            @menu-click="handleContextMenuClick"
          >
            <span
              class="pointer-events-none fixed size-0"
              :style="contextMenuAnchorStyle"
            />
          </a-dropdown>
        </Teleport>

        <!-- 交互式表单预览弹窗 -->
        <FormPreviewModal
          v-model:open="previewOpen"
          :form-schema="previewSchema"
          :form-title="formTitle"
          :workflow-nodes="props.schema.nodes"
        />

        <!-- AI 表单 Schema 生成抽屉 -->
        <AiFormDrawer
          v-model:open="aiDrawerOpen"
          :current-schema="formSchema"
          @apply="handleAiApply"
          @preview-schema="openPreview"
        />
      </section>

      <DragOverlay class="form-drag-overlay" :drop-animation="null">
        <CanvasDragOverlayCard
          v-if="dragOverlayState"
          :overlay="dragOverlayState"
          :form-config="formSchema.config"
          :is-compact-viewport="isCompactViewport"
          :force-vertical="isDragOverlayInSubform"
        />
      </DragOverlay>
    </DragDropProvider>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import { DragDropProvider, DragOverlay } from '@dnd-kit/vue'
import type {
  DragEndEvent,
  DragMoveEvent,
  DragOverEvent,
  DragStartEvent,
} from '@dnd-kit/vue'
import { message } from 'antdv-next'
import { Icon } from '@/components/icon'
import type {
  ApprovalFormSchema,
  ApprovalWorkflowSchema,
  FormGridSpan,
  FormNodeSchema,
} from '@/components/approval-designer'
import type { AiFormApplyMode } from './ai-generator'
import { FORM_DESIGNER_CANVAS_KEY } from './context'
import {
  FORM_DND_PLUGINS,
  FORM_DND_SENSORS,
  isCompactNodeDrag,
  isFormDndDragData,
  resolveDropTargetFromDnd,
} from './dnd'
import type { FormDragOperationLike, FormDragOverlayState } from './dnd'
import { getWidgetDefinition } from './registry'
import type { PaletteItem } from './registry'
import { findNodeLocation, toFormLabelAlign } from './schema'
import { buildKitAppendSchema } from './kits'
import type { FormBusinessKit } from './kits'
import { FORM_TEMPLATE_PRESETS } from './templates'
import type { FormTemplatePreset } from './templates'
import { useFormDesigner } from './useFormDesigner'
import { usePanelResize } from './usePanelResize'
import AiFormDrawer from './components/ai-form-drawer.vue'
import CanvasDragOverlayCard from './components/canvas/drag-overlay-card.vue'
import CanvasDropArea from './components/canvas/drop-area.vue'
import CanvasNode from './components/canvas/index.vue'
import DeviceFrame from './components/device-frame.vue'
import InspectorPanel from './components/inspector/index.vue'
import PaletteSidebar from './components/palette-sidebar.vue'
import FormPreviewModal from './components/preview/index.vue'

const SHORTCUT_GUIDE = [
  { label: '复制 / 粘贴组件', keys: 'Ctrl+C / V' },
  { label: '快速创建副本', keys: 'Ctrl+D' },
  { label: '撤销 / 重做', keys: 'Ctrl+Z / Shift+Z' },
  { label: '删除选中组件', keys: 'Delete' },
  { label: '上下切换选中', keys: '↑ / ↓' },
  { label: '画布缩放', keys: 'Ctrl + 滚轮' },
  { label: '行内修改标题', keys: '双击标题' },
  { label: '取消选中', keys: 'Esc' },
] as const

const props = withDefaults(
  defineProps<{
    /**
     * @desc 当前审批流完整 Schema
     */
    schema: ApprovalWorkflowSchema
    /**
     * @desc 当前步骤是否处于激活显示态，用于控制键盘快捷键作用域
     */
    active?: boolean
    /**
     * @desc 当前步骤是否可见（切换离开表单步骤时自动退出全屏）
     */
    visible?: boolean
  }>(),
  { active: true, visible: true }
)

const emits = defineEmits<{
  'update:schema': [schema: ApprovalWorkflowSchema]
  'open-schema': []
}>()

const shellRef = useTemplateRef<HTMLElement>('shellRef')
const canvasSlotRef = useTemplateRef<HTMLElement>('canvasSlotRef')
const canvasColumnRef = useTemplateRef<HTMLElement>('canvasColumnRef')
const canvasViewportRef = useTemplateRef<HTMLElement>('canvasViewportRef')
const isFullscreen = shallowRef(false)
const fullscreenIntended = shallowRef(false)
let fullscreenAnim: Animation | null = null
const aiDrawerOpen = shallowRef(false)
const previewOpen = shallowRef(false)
const previewTarget = shallowRef<ApprovalFormSchema | null>(null)
const resizingNodeId = shallowRef<string | null>(null)
const editingNodeId = shallowRef<string | null>(null)

const { resizingSide, isCompact, shellGridStyle, startResize, resetSideWidth } =
  usePanelResize({ shellRef })

/**
 * 紧凑模式下左右侧栏浮层的展开状态
 */
const leftPanelOpen = shallowRef(false)
const rightPanelOpen = shallowRef(false)

function toggleLeftPanel() {
  leftPanelOpen.value = !leftPanelOpen.value
  if (leftPanelOpen.value) rightPanelOpen.value = false
}

function toggleRightPanel() {
  rightPanelOpen.value = !rightPanelOpen.value
  if (rightPanelOpen.value) leftPanelOpen.value = false
}

function closeCompactPanels() {
  leftPanelOpen.value = false
  rightPanelOpen.value = false
}

/** 回到三栏布局时收起浮层，避免残留展开状态 */
watch(isCompact, (compact) => {
  if (!compact) closeCompactPanels()
})

function cancelFullscreenAnimation() {
  if (fullscreenAnim) {
    fullscreenAnim.cancel()
    fullscreenAnim = null
  }
}

async function enterFullscreen() {
  const columnEl = canvasColumnRef.value
  const fromRect = columnEl?.getBoundingClientRect()

  cancelFullscreenAnimation()
  fullscreenIntended.value = true
  isFullscreen.value = true
  await nextTick()

  const el = canvasColumnRef.value
  if (
    !fullscreenIntended.value ||
    !el ||
    !fromRect ||
    typeof el.animate !== 'function'
  ) {
    return
  }

  const anim = el.animate(
    [
      {
        top: `${fromRect.top}px`,
        left: `${fromRect.left}px`,
        width: `${fromRect.width}px`,
        height: `${fromRect.height}px`,
        borderRadius: '10px',
        boxShadow: '0 24px 64px rgb(15 23 42 / 22%)',
      },
      {
        top: '0px',
        left: '0px',
        width: `${window.innerWidth}px`,
        height: `${window.innerHeight}px`,
        borderRadius: '0px',
        boxShadow: '0 0 0 rgb(15 23 42 / 0%)',
      },
    ],
    {
      duration: 280,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    }
  )
  fullscreenAnim = anim
  try {
    await anim.finished
  } catch {
    // 动画被快速切换打断时忽略 AbortError
  } finally {
    if (fullscreenAnim === anim) {
      fullscreenAnim = null
    }
  }
}

async function exitFullscreen() {
  const el = canvasColumnRef.value
  const slotEl = canvasSlotRef.value
  const fromRect = el?.getBoundingClientRect()
  const toRect = slotEl?.getBoundingClientRect()

  cancelFullscreenAnimation()
  fullscreenIntended.value = false

  if (
    !el ||
    !fromRect ||
    !toRect ||
    toRect.width <= 0 ||
    toRect.height <= 0 ||
    typeof el.animate !== 'function'
  ) {
    isFullscreen.value = false
    return
  }

  const anim = el.animate(
    [
      {
        top: `${fromRect.top}px`,
        left: `${fromRect.left}px`,
        width: `${fromRect.width}px`,
        height: `${fromRect.height}px`,
        borderRadius: '0px',
        boxShadow: '0 0 0 rgb(15 23 42 / 0%)',
      },
      {
        top: `${toRect.top}px`,
        left: `${toRect.left}px`,
        width: `${toRect.width}px`,
        height: `${toRect.height}px`,
        borderRadius: '10px',
        boxShadow: '0 20px 56px rgb(15 23 42 / 18%)',
      },
    ],
    {
      duration: 240,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    }
  )
  fullscreenAnim = anim
  try {
    await anim.finished
  } catch {
    // 动画被取消时不再落位
    return
  } finally {
    if (fullscreenAnim === anim) {
      fullscreenAnim = null
    }
  }

  if (!fullscreenIntended.value) {
    isFullscreen.value = false
    anim.cancel()
  }
}

function toggleFullscreen() {
  if (fullscreenIntended.value) {
    void exitFullscreen()
  } else {
    void enterFullscreen()
  }
}

watch(
  () => props.visible,
  (visible) => {
    if (!visible && (isFullscreen.value || fullscreenIntended.value)) {
      cancelFullscreenAnimation()
      fullscreenIntended.value = false
      isFullscreen.value = false
    }
  }
)

function handleFullscreenKeydown(event: KeyboardEvent) {
  if (
    event.key === 'Escape' &&
    props.active &&
    fullscreenIntended.value &&
    !dragSource.value &&
    !previewOpen.value &&
    !aiDrawerOpen.value &&
    !editingNodeId.value
  ) {
    void exitFullscreen()
  }
}

onMounted(() => window.addEventListener('keydown', handleFullscreenKeydown))
onBeforeUnmount(() => {
  cancelFullscreenAnimation()
  window.removeEventListener('keydown', handleFullscreenKeydown)
})

const {
  formSchema,
  selectedId,
  selectedNode,
  selectedLocation,
  allNodes,
  dataNodes,
  nodeMap,
  validationIssues,
  errorIssues,
  errorNodeIds,
  viewport,
  zoom,
  zoomLabel,
  canUndo,
  canRedo,
  undoCount,
  redoCount,
  dragSource,
  dropTarget,
  invalidDropContainerId,
  hasClipboardNode,
  selectNode,
  quickAddFromPalette,
  addQuickFieldToContainer,
  updateNode,
  setNodeSpan,
  applyUniformSpan,
  updateFormConfig,
  removeNode,
  duplicateNode,
  copyNode,
  pasteNode,
  moveNodeStep,
  startPaletteDrag,
  startNodeDrag,
  endDrag,
  setDropTarget,
  executeDrop,
  applyFormSchema,
  appendFormSchema,
  clearForm,
  addLinkageRule,
  updateLinkageRule,
  removeLinkageRule,
  undo,
  redo,
  zoomIn,
  zoomOut,
  resetZoom,
} = useFormDesigner({
  getWorkflowSchema: () => props.schema,
  isActive: () => props.active && !previewOpen.value && !aiDrawerOpen.value,
  onEmitWorkflowSchema: (next) => emits('update:schema', next),
})

/* ==================== @dnd-kit/vue 拖拽编排 ==================== */

const dragOverlayState = shallowRef<FormDragOverlayState | null>(null)
let suppressClickUntil = 0

function consumeSuppressClick() {
  return performance.now() < suppressClickUntil
}

const isDragOverlayInSubform = computed(() => {
  const state = dragOverlayState.value
  if (!state || state.source.kind !== 'node') return false
  const parentId = findNodeLocation(
    formSchema.value.fields,
    state.source.node.id
  )?.parentId
  return parentId ? nodeMap.value.get(parentId)?.type === 'subform' : false
})

function syncDndDropTarget(
  target: DragOverEvent['operation']['target'],
  pointer: { x: number; y: number } | null | undefined,
  operation: FormDragOperationLike
) {
  setDropTarget(
    resolveDropTargetFromDnd(
      target,
      pointer,
      formSchema.value.fields,
      canvasViewportRef.value,
      operation
    )
  )
}

function handleDndStart(event: DragStartEvent) {
  const source = event.operation.source
  if (!source || !isFormDndDragData(source.data)) return
  const data = source.data
  const rect = source.element?.getBoundingClientRect()
  const startPos = event.operation.position.initial

  if (data.kind === 'palette') {
    startPaletteDrag(data.item)
    dragOverlayState.value = {
      source: data,
      compact: true,
      width: 168,
      offsetX: rect ? startPos.x - rect.left - 84 : 0,
      offsetY: rect ? startPos.y - rect.top - 22 : 0,
    }
  } else {
    startNodeDrag(data.node)
    const isCompact = isCompactNodeDrag(data.node, rect?.height)
    dragOverlayState.value = {
      source: data,
      compact: isCompact,
      width: rect?.width ?? 320,
      offsetX: isCompact && rect ? startPos.x - rect.left - 116 : 0,
      offsetY: isCompact && rect ? startPos.y - rect.top - 25 : 0,
    }
  }

  syncDndDropTarget(
    event.operation.target,
    event.operation.position.current,
    event.operation
  )
}

function handleDndOver(event: DragOverEvent) {
  syncDndDropTarget(
    event.operation.target,
    event.operation.position.current,
    event.operation
  )
}

function handleDndMove(event: DragMoveEvent) {
  syncDndDropTarget(
    event.operation.target,
    event.to ?? event.operation.position.current,
    event.operation
  )
}

function handleDndEnd(event: DragEndEvent) {
  dragOverlayState.value = null
  suppressClickUntil = performance.now() + 100

  if (event.canceled) {
    endDrag()
    return
  }

  syncDndDropTarget(
    event.operation.target,
    event.operation.position.current,
    event.operation
  )
  const invalidContainerId = invalidDropContainerId.value
  const applied = executeDrop()
  if (!applied && invalidContainerId) {
    const container = nodeMap.value.get(invalidContainerId)
    const containerLabel = container?.type === 'subform' ? '明细子表' : '该容器'
    message.warning(`${containerLabel}暂不支持放入当前组件`)
  }
}

/* ==================== 单例节点右键菜单 ==================== */

const contextMenuOpen = shallowRef(false)
const contextMenuX = shallowRef(0)
const contextMenuY = shallowRef(0)
const contextMenuNodeId = shallowRef<string | null>(null)

const contextMenuAnchorStyle = computed(() => ({
  left: `${contextMenuX.value}px`,
  top: `${contextMenuY.value}px`,
}))

const contextMenuItems = computed(() => {
  const nodeId = contextMenuNodeId.value
  if (!nodeId) {
    return [
      {
        key: 'canvas-paste',
        label: '粘贴组件到末尾 (Ctrl+V)',
        disabled: !hasClipboardNode.value,
      },
      { type: 'divider' },
      {
        key: 'canvas-span-24',
        label: '一键单列排版 (24)',
        disabled: formSchema.value.fields.length === 0,
      },
      {
        key: 'canvas-span-12',
        label: '一键双列排版 (12)',
        disabled: formSchema.value.fields.length === 0,
      },
      {
        key: 'canvas-span-8',
        label: '一键三列排版 (8)',
        disabled: formSchema.value.fields.length === 0,
      },
    ]
  }
  const node = nodeMap.value.get(nodeId)
  if (!node) return []

  const loc = findNodeLocation(formSchema.value.fields, node.id)
  const siblings = loc?.parentId
    ? (nodeMap.value.get(loc.parentId)?.children ?? [])
    : formSchema.value.fields
  const def = getWidgetDefinition(node.type)

  const items: Record<string, unknown>[] = [
    {
      key: 'rename',
      label: '重命名标题',
      disabled: Boolean(node.layout.labelHidden),
    },
    { type: 'divider' },
    { key: 'copy', label: '复制 (Ctrl+C)' },
    {
      key: 'paste',
      label: '粘贴到此处 (Ctrl+V)',
      disabled: !hasClipboardNode.value,
    },
    { key: 'duplicate', label: '创建副本 (Ctrl+D)' },
    { type: 'divider' },
  ]

  if (def.capabilities.hasDataBinding) {
    items.push({
      key: 'toggle-required',
      label: node.validation?.required ? '取消必填' : '设为必填',
    })
  }

  if (effectiveNodeViewport.value !== 'mobile') {
    items.push({
      key: 'toggle-span',
      label: node.layout.span === 24 ? '切换为半行 (1/2)' : '切换为整行 (24)',
    })
  }

  items.push(
    { type: 'divider' },
    {
      key: 'move-up',
      label: '上移一位',
      disabled: !loc || loc.index <= 0,
    },
    {
      key: 'move-down',
      label: '下移一位',
      disabled: !loc || loc.index >= siblings.length - 1,
    },
    {
      key: 'remove',
      label: '删除组件 (Delete)',
      danger: true,
    }
  )

  return items
})

function openContextMenu(event: MouseEvent, node: FormNodeSchema) {
  editingNodeId.value = null
  selectNode(node.id)
  contextMenuNodeId.value = node.id
  contextMenuOpen.value = false
  contextMenuX.value = event.clientX
  contextMenuY.value = event.clientY
  nextTick(() => {
    contextMenuOpen.value = true
  })
}

function openCanvasContextMenu(event: MouseEvent) {
  event.preventDefault()
  editingNodeId.value = null
  selectNode(null)
  contextMenuNodeId.value = null
  contextMenuOpen.value = false
  contextMenuX.value = event.clientX
  contextMenuY.value = event.clientY
  nextTick(() => {
    contextMenuOpen.value = true
  })
}

function handleApplyUniformSpan(span: FormGridSpan) {
  applyUniformSpan(span)
  const label = span === 24 ? '单列' : span === 12 ? '双列' : '三列'
  message.success(`已切换为${label}排版（可按 Ctrl+Z 撤销）`)
}

function handleContextMenuClick({ key }: { key: number | string }) {
  const menuKey = String(key)
  if (menuKey === 'canvas-paste') {
    if (pasteNode(null) && selectedId.value) {
      scrollToNode(selectedId.value)
    }
    return
  }
  if (menuKey === 'canvas-span-24') {
    handleApplyUniformSpan(24)
    return
  }
  if (menuKey === 'canvas-span-12') {
    handleApplyUniformSpan(12)
    return
  }
  if (menuKey === 'canvas-span-8') {
    handleApplyUniformSpan(8)
    return
  }

  const nodeId = contextMenuNodeId.value
  const node = nodeId ? nodeMap.value.get(nodeId) : null
  if (!node) return

  switch (menuKey) {
    case 'rename':
      editingNodeId.value = node.id
      break
    case 'copy':
      if (copyNode(node.id)) {
        message.success('已复制组件，按 Ctrl+V 粘贴')
      }
      break
    case 'paste':
      if (pasteNode(node.id) && selectedId.value) {
        scrollToNode(selectedId.value)
      }
      break
    case 'duplicate':
      duplicateNode(node.id)
      if (selectedId.value) scrollToNode(selectedId.value)
      break
    case 'toggle-required':
      updateNode(node.id, (current) => ({
        ...current,
        validation: {
          ...current.validation,
          required: !current.validation?.required,
        },
      }))
      break
    case 'toggle-span':
      setNodeSpan(node.id, node.layout.span === 24 ? 12 : 24)
      break
    case 'move-up':
      moveNodeStep(node.id, -1)
      break
    case 'move-down':
      moveNodeStep(node.id, 1)
      break
    case 'remove':
      removeNode(node.id)
      break
  }
}

/* ==================== 画布上下文 Provide ==================== */

function handleNodeSelect(id: string) {
  if (consumeSuppressClick()) return
  if (editingNodeId.value && editingNodeId.value !== id) {
    editingNodeId.value = null
  }
  selectNode(id)
}

function handleCanvasBackgroundClick() {
  editingNodeId.value = null
  selectNode(null)
}

function renameNode(id: string, label: string) {
  updateNode(id, (current) => ({ ...current, label }), 'label')
}

provide(FORM_DESIGNER_CANVAS_KEY, {
  selectedId,
  dragSource,
  dropTarget,
  invalidDropContainerId,
  errorNodeIds,
  resizingNodeId,
  editingNodeId,
  selectNode: handleNodeSelect,
  moveNode: moveNodeStep,
  duplicateNode: (id) => {
    duplicateNode(id)
    if (selectedId.value) scrollToNode(selectedId.value)
  },
  removeNode,
  renameNode,
  setNodeSpan,
  setResizingNodeId: (id) => {
    resizingNodeId.value = id
  },
  setEditingNodeId: (id) => {
    editingNodeId.value = id
  },
  quickAddColumn: (containerId, type, label) => {
    if (
      addQuickFieldToContainer(containerId, type, label) &&
      selectedId.value
    ) {
      scrollToNode(selectedId.value)
    }
  },
  openContextMenu,
})

/* ==================== 导航定位 / 缩放 ==================== */

function scrollToNode(id: string | null) {
  if (editingNodeId.value && editingNodeId.value !== id) {
    editingNodeId.value = null
  }
  selectNode(id)
  if (!id) return
  nextTick(() => {
    const el = canvasViewportRef.value?.querySelector<HTMLElement>(
      `[data-node-id="${CSS.escape(id)}"]`
    )
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  })
}

function handleStatusIssueClick() {
  const firstError = errorIssues.value.find((issue) => issue.nodeId)
  if (firstError?.nodeId) {
    scrollToNode(firstError.nodeId)
    return
  }
  handleCanvasBackgroundClick()
}

function handleCanvasWheel(event: WheelEvent) {
  if (!event.ctrlKey && !event.metaKey) return
  event.preventDefault()
  if (event.deltaY < 0) zoomIn()
  else zoomOut()
}

function handlePaletteAdd(item: PaletteItem) {
  if (consumeSuppressClick()) return
  if (quickAddFromPalette(item) && selectedId.value) {
    scrollToNode(selectedId.value)
  }
}

const formTitle = computed(
  () => props.schema.settings.name?.trim() || '未命名审批表单'
)

const quickStartTemplates = FORM_TEMPLATE_PRESETS.slice(0, 3)

const isSelectedInSubform = computed(() => {
  const parentId = selectedLocation.value?.parentId
  if (!parentId) return false
  return nodeMap.value.get(parentId)?.type === 'subform'
})

const previewSchema = computed(() => previewTarget.value ?? formSchema.value)

const viewportOptions = [
  { label: '桌面', value: 'desktop' },
  { label: '平板', value: 'tablet' },
  { label: '移动', value: 'mobile' },
  { label: '自定义', value: 'custom' },
]

const customWidth = shallowRef<number | null>(760)
const customHeight = shallowRef<number | null>(640)

const effectiveCustomWidth = computed(() =>
  Math.max(320, customWidth.value ?? 760)
)
const effectiveCustomHeight = computed(() =>
  Math.max(320, customHeight.value ?? 640)
)

const isCompactViewport = computed(
  () =>
    viewport.value === 'mobile' ||
    (viewport.value === 'custom' && effectiveCustomWidth.value <= 480)
)

const effectiveNodeViewport = computed(() =>
  isCompactViewport.value ? 'mobile' : viewport.value
)

const canvasMaxWidth = computed(() => {
  if (viewport.value === 'mobile') return '396px'
  if (viewport.value === 'tablet') return '744px'
  if (viewport.value === 'custom') return `${effectiveCustomWidth.value}px`
  return '880px'
})

const canvasStageClass = computed(() => {
  if (viewport.value === 'mobile') return 'h-full flex-1 max-h-780 my-auto'
  if (viewport.value === 'tablet') return 'h-full flex-1 max-h-900 my-auto'
  if (viewport.value === 'custom') return 'max-h-full my-auto'
  return 'h-full flex-1'
})

const isSubmitBlock = computed(
  () =>
    isCompactViewport.value || formSchema.value.config.submitAlign === 'block'
)

const submitBarClass = computed(() => {
  const marginClass = isCompactViewport.value ? 'mx-10' : 'mx-12'
  if (isSubmitBlock.value) return `${marginClass} justify-stretch`
  switch (formSchema.value.config.submitAlign) {
    case 'left':
      return `${marginClass} justify-start`
    case 'center':
      return `${marginClass} justify-center`
    default:
      return `${marginClass} justify-end`
  }
})

const canvasBodyClass = computed(() => {
  if (formSchema.value.fields.length === 0) return 'p-20'
  if (isCompactViewport.value) return 'px-10 pb-20 pt-42'
  return 'px-20 pb-22 pt-42'
})

function openPreview(target: ApprovalFormSchema) {
  previewTarget.value = target
  previewOpen.value = true
}

function handleApplyTemplate(preset: FormTemplatePreset) {
  applyFormSchema(preset.createSchema())
  message.success(`已应用「${preset.title}」模板`)
}

function handleAppendKit(kit: FormBusinessKit) {
  const firstAddedId = appendFormSchema(buildKitAppendSchema(kit))
  if (firstAddedId) {
    scrollToNode(firstAddedId)
  }
  message.success(`已添加「${kit.title}」到表单（可按 Ctrl+Z 撤销）`)
}

function handleAiApply(generated: ApprovalFormSchema, mode: AiFormApplyMode) {
  if (mode === 'append') {
    appendFormSchema(generated)
    message.success('已将 AI 生成的字段追加到画布')
  } else {
    applyFormSchema(generated)
    message.success('已将 AI 生成的表单 Schema 应用到画布')
  }
  aiDrawerOpen.value = false
}

function handleClearForm() {
  clearForm()
  message.success('画布已清空，可按 Ctrl+Z 撤销')
}
</script>

<style scoped>
.form-canvas-column {
  container-type: inline-size;
}

.form-canvas-column.is-fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1005;
  width: 100vw;
  height: 100dvh;
  will-change: top, left, width, height;
}

.form-designer-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: 8px;
  align-items: center;
}

.toolbar-left {
  justify-self: start;
}

.toolbar-center {
  justify-self: center;
}

.toolbar-right {
  justify-self: end;
}

/* 三段内容（历史操作 / 设备切换 / 核心操作）在中等宽度下已放不进一行，
   提前把设备切换换到第二行，避免与左右两端重叠 */
@container (max-width: 930px) {
  .form-designer-toolbar {
    grid-template-columns: minmax(0, 1fr) auto;
    row-gap: 8px;
  }

  .toolbar-center {
    grid-column: 1 / -1;
    justify-self: center;
    order: 3;
  }
}

/* 画布进一步变窄时隐藏操作按钮文案，避免左右两段在首行互相挤压 */
@container (max-width: 700px) {
  .toolbar-btn-label {
    display: none;
  }
}

/* 极窄时三段改为竖排居中，避免首行左右两段重叠 */
@container (max-width: 520px) {
  .form-designer-toolbar {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 6px;
    justify-items: center;
  }

  .toolbar-left,
  .toolbar-right {
    justify-self: center;
  }

  .toolbar-center {
    grid-column: auto;
    order: 0;
  }
}

/* ==================== 紧凑模式：画布独占 + 侧栏浮层 ==================== */
.is-compact .designer-side {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 30;
  width: 300px;
  max-width: calc(100% - 48px);
  background-color: rgb(var(--w-bg-container));
  box-shadow: 0 0 24px rgb(15 23 42 / 14%);
  transition: transform 0.22s ease;
}

.is-compact .designer-side--left {
  left: 0;
  transform: translateX(-100%);
}

.is-compact .designer-side--right {
  right: 0;
  transform: translateX(100%);
}

.is-compact .designer-side.is-open {
  transform: none;
}

/* 浮层模式下不再需要拖拽调宽手柄 */
.is-compact .panel-resizer {
  display: none;
}

.form-canvas-viewport {
  background-color: rgb(var(--w-bg-page));
}

/* 拖拽悬停在画布空白区域时的整体高亮，弥补仅靠插入指示线无法表达「此处可放置」的问题。
   outline 不参与布局，且支持虚线，不会挤压画布内容 */
.is-drop-root {
  outline: 1px dashed rgb(var(--w-color-primary) / 45%);
  outline-offset: -1px;
  background-color: rgb(var(--w-color-primary) / 4%);
  border-radius: 10px;
  transition: background-color 0.15s ease;
}

.form-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 360px;
  padding: 24px;
  text-align: center;
  background: rgb(var(--w-bg-fill) / 40%);
  border: 1px dashed rgb(var(--w-border-main));
  border-radius: 10px;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease;
}

.is-dragging-palette .form-empty-state {
  background: rgb(var(--w-color-primary) / 5%);
  border-color: rgb(var(--w-color-primary) / 50%);
}

.panel-resizer {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 20;
  width: 8px;
  touch-action: none;
  cursor: col-resize;
}

.panel-resizer::after {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  content: '';
  background: transparent;
  transform: translateX(-50%);
  transition: background-color 0.15s ease;
}

.panel-resizer:hover::after {
  background: rgb(var(--w-color-primary) / 55%);
}

.panel-resizer.is-active::after {
  background: rgb(var(--w-color-primary));
}

.panel-resizer-right {
  right: -4px;
}

.panel-resizer-left {
  left: -4px;
}

.form-drag-overlay[data-dnd-dragging] {
  width: auto;
  max-width: none;
  height: auto;
  max-height: none;
  padding: 0;
  margin: 0;
  overflow: visible;
  background: transparent;
  border: 0;
}
</style>
