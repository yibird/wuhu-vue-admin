<template>
  <div class="lc-canvas min-h-0 min-w-0 flex flex-col overflow-hidden">
    <div class="lc-canvas__bar shrink-0 px-10 py-6">
      <CanvasToolbar
        :view="view"
        :fullscreen="fullscreen"
        @toggle-fullscreen="emits('toggle-fullscreen')"
      />
    </div>

    <div class="lc-canvas__body min-h-0 flex-1">
      <div
        ref="viewportRef"
        class="lc-canvas__viewport"
        :class="{
          'is-panning': view.panning.value || spacePressed,
          'is-dragging': Boolean(interaction.dragState.value?.active),
        }"
        :style="gridStyle"
        @pointerdown="interaction.onViewportPointerDown"
        @wheel="view.handleWheel"
        @dragover="interaction.onViewportDragOver"
        @dragleave="interaction.onViewportDragLeave"
        @drop="interaction.onViewportDrop"
        @contextmenu.prevent="onContextMenu"
      >
        <div
          ref="stageRef"
          class="lc-canvas__stage"
          :style="view.stageStyle.value"
        >
          <DeviceFrame
            :kind="deviceShellKind"
            :landscape="isLandscape"
            :width="deviceSize.width"
            :height="deviceSize.height"
            @scroll="designer.overlayRevision.value += 1"
          >
            <div
              class="lc-device"
              :class="{ 'is-shelled': Boolean(deviceShellKind) }"
              data-drop-container="__root__"
              :style="deviceStyle"
            >
              <a-config-provider :theme="antdTheme">
                <RuntimeProvider :runtime="designer.runtime">
                  <DesignNode
                    v-for="nodeId in rootIds"
                    :key="nodeId"
                    :node-id="nodeId"
                    parent-layout="block"
                  />
                </RuntimeProvider>
              </a-config-provider>

              <div v-if="!rootIds.length" class="lc-device__empty">
                <div class="lc-device__empty-icon">
                  <Icon name="i-lucide:layout-template" :size="24" />
                </div>
                <div class="text-sm text-main font-600">空白画布</div>
                <div class="text-xs text-secondary">
                  从左侧面板拖入组件，或用自然语言让 AI 直接生成页面
                </div>
                <div class="mt-4 flex-y-center gap-8">
                  <a-button type="primary" @click="emits('open-ai')">
                    <template #icon>
                      <Icon name="i-lucide:sparkles" :size="14" />
                    </template>
                    AI 生成页面
                  </a-button>
                  <a-button @click="designer.addNode('Flex')">
                    添加弹性容器
                  </a-button>
                </div>
              </div>
            </div>
          </DeviceFrame>

          <CanvasOverlay
            :stage-el="stageRef"
            :zoom="view.zoom.value"
            :drop-target="interaction.dropTarget.value"
            :drag-state="interaction.dragState.value"
            :resize-state="interaction.resizeState.value"
            :guides="interaction.guides.value"
            :marquee="interaction.marquee.value"
            @start-resize="interaction.startResize"
          />
        </div>
      </div>
    </div>

    <CanvasBreadcrumb />

    <NodeContextMenu
      :open="menu.open"
      :x="menu.x"
      :y="menu.y"
      :node-id="menu.nodeId"
      @close="menu.open = false"
    />
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  reactive,
  shallowRef,
  watch,
} from 'vue'
import type { CSSProperties } from 'vue'
import { Icon } from '@/components/icon'
import { ROOT_ID } from '../../core/schema'
import { RuntimeProvider } from '../runtime'
import CanvasBreadcrumb from './canvas-breadcrumb.vue'
import CanvasOverlay from './canvas-overlay.vue'
import CanvasToolbar from './canvas-toolbar.vue'
import DesignNode from './design-node.vue'
import DeviceFrame from './device-frame.vue'
import NodeContextMenu from './node-context-menu.vue'
import { findNodeElementAt } from '../../utils/canvas-geometry'
import {
  useCanvasInteraction,
  useCanvasView,
  useDesignerContext,
} from '../../hooks'

const props = defineProps<{
  spacePressed: boolean
  fullscreen: boolean
}>()
const emits = defineEmits<{
  'toggle-fullscreen': []
  'open-ai': []
}>()

const designer = useDesignerContext()
const viewportRef = shallowRef<HTMLElement>()
const stageRef = shallowRef<HTMLElement>()
const spacePressed = computed(() => props.spacePressed)

const rootIds = computed(
  () => designer.activeDoc.value.getChildrenRef(ROOT_ID).value
)

const deviceSize = computed(() => designer.deviceSize.value)

const view = useCanvasView({
  viewport: viewportRef,
  deviceSize: () => deviceSize.value,
  contentSize: () => {
    const stage = stageRef.value
    if (!stage) return undefined
    return { width: stage.offsetWidth, height: stage.offsetHeight }
  },
})

const interaction = useCanvasInteraction({
  designer,
  view,
  viewport: viewportRef,
  stage: stageRef,
  spacePressed,
})

const menu = reactive<{
  open: boolean
  x: number
  y: number
  nodeId?: string
}>({ open: false, x: 0, y: 0, nodeId: undefined })

const PHONE_MAX_SHORT_SIDE = 480
const TABLET_MAX_SHORT_SIDE = 834

const deviceShellKind = computed<'phone' | 'tablet' | undefined>(() => {
  const device = designer.previewDevice.value
  if (device === 'mobile') return 'phone'
  if (device === 'tablet') return 'tablet'
  if (device === 'custom') {
    const shortSide = Math.min(deviceSize.value.width, deviceSize.value.height)
    if (shortSide <= PHONE_MAX_SHORT_SIDE) return 'phone'
    if (shortSide <= TABLET_MAX_SHORT_SIDE) return 'tablet'
  }
  return undefined
})

const isLandscape = computed(
  () => deviceSize.value.width > deviceSize.value.height
)

const deviceStyle = computed<CSSProperties>(() => {
  if (deviceShellKind.value) {
    return {
      width: '100%',
      minHeight: '100%',
      background: designer.theme.value.background || undefined,
    }
  }
  return {
    width: `${deviceSize.value.width}px`,
    minHeight: `${deviceSize.value.height}px`,
    background: designer.theme.value.background || undefined,
  }
})

const antdTheme = computed(() => {
  const primary = designer.theme.value.primaryColor
  const radius = designer.theme.value.borderRadius
  return {
    token: {
      ...(primary && /^#[0-9a-fA-F]{6}$/.test(primary)
        ? { colorPrimary: primary }
        : {}),
      ...(typeof radius === 'number' ? { borderRadius: radius } : {}),
    },
  }
})

const gridStyle = computed<CSSProperties>(() => {
  if (!view.showGrid.value) return {}
  const step = Math.max(10, 20 * view.zoom.value)
  return {
    backgroundImage:
      'radial-gradient(rgb(var(--w-border-main) / 55%) 1px, transparent 1px)',
    backgroundSize: `${step}px ${step}px`,
    backgroundPosition: `${view.panX.value}px ${view.panY.value}px`,
  }
})

function onContextMenu(event: MouseEvent) {
  const target = event.target
  if (
    !(target instanceof Element) ||
    !target.closest('.lc-device') ||
    target.closest('[data-canvas-ui]')
  ) {
    return
  }

  const nodeEl = findNodeElementAt(event.clientX, event.clientY)
  if (nodeEl) {
    const id = nodeEl.getAttribute('data-node-id')
    if (id) {
      if (!designer.selectedIds.value.includes(id)) designer.select(id)
      menu.nodeId = id
    }
  } else {
    menu.nodeId = undefined
  }
  menu.open = true
  menu.x = event.clientX
  menu.y = event.clientY
}

// 仅在切换设备预设或切换全屏时自动适配视口，编辑节点绝不跳动视口位置
watch(
  () => [designer.previewDevice.value, props.fullscreen],
  () => {
    nextTick(() => view.fit())
  }
)

onBeforeUnmount(() => {
  interaction.dispose()
})
</script>

<style scoped lang="less">
.lc-canvas__bar {
  background: rgb(var(--w-bg-container));
  border-bottom: 1px solid rgb(var(--w-border-secondary));
}

.lc-canvas__body {
  position: relative;
  overflow: hidden;
  background: rgb(var(--w-bg-page));
}

.lc-canvas__viewport {
  position: absolute;
  inset: 0;
  overflow: hidden;
  cursor: default;
  user-select: none;

  &.is-panning {
    cursor: grab;
  }

  &.is-panning:active {
    cursor: grabbing;
  }
}

.lc-canvas__stage {
  position: absolute;
  top: 0;
  left: 0;
  width: max-content;
  height: max-content;
  will-change: transform;
}

.lc-device {
  position: relative;
  box-sizing: border-box;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 6px;
  box-shadow: var(--w-shadow-card);
}

.lc-device.is-shelled {
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.lc-device__empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  padding: 24px;
  text-align: center;
}

.lc-device__empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: 4px;
  color: rgb(var(--w-color-primary));
  background: rgb(var(--w-color-primary) / 8%);
  border-radius: 12px;
}
</style>
