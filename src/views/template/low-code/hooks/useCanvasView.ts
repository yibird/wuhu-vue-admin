import { computed, onMounted, shallowRef } from 'vue'
import type { ComputedRef, CSSProperties, Ref, ShallowRef } from 'vue'

export interface CanvasViewApi {
  zoom: ShallowRef<number>
  panX: ShallowRef<number>
  panY: ShallowRef<number>
  showGrid: ShallowRef<boolean>
  panning: ShallowRef<boolean>
  zoomIn: () => void
  zoomOut: () => void
  resetZoom: () => void
  setZoom: (value: number) => void
  zoomAt: (clientX: number, clientY: number, factor: number) => void
  handleWheel: (event: WheelEvent) => void
  fit: () => void
  center: () => void
  startPan: (event: PointerEvent) => void
  updatePan: (event: PointerEvent) => void
  endPan: () => void
  stageStyle: ComputedRef<CSSProperties>
}

const MIN_ZOOM = 0.2
const MAX_ZOOM = 3
const EDGE_MARGIN = 32

export interface CanvasViewOptions {
  viewport: Ref<HTMLElement | undefined>
  deviceSize: () => { width: number; height: number }
  contentSize?: () => { width: number; height: number } | undefined
}

/**
 * 画布视口变换（平移 / 缩放 / 适应视口 / 网格开关）。
 * 仅在初始化、切换设备或用户主动点击适应时居中，编辑节点导致高度变化时绝不跳动视口。
 */
export function useCanvasView(options: CanvasViewOptions): CanvasViewApi {
  const zoom = shallowRef(1)
  const panX = shallowRef(EDGE_MARGIN)
  const panY = shallowRef(EDGE_MARGIN)
  const showGrid = shallowRef(true)
  const panning = shallowRef(false)

  const panOrigin = { x: 0, y: 0, panX: 0, panY: 0 }

  function measureContent() {
    const measured = options.contentSize?.()
    if (measured && measured.width > 0 && measured.height > 0) {
      return measured
    }
    return options.deviceSize()
  }

  function clampZoom(value: number) {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(value.toFixed(3))))
  }

  function clampPan() {
    const viewport = options.viewport.value
    if (!viewport) return
    const rect = viewport.getBoundingClientRect()
    const { width, height } = measureContent()
    if (!rect.width || !rect.height || !width || !height) return

    const contentW = width * zoom.value
    const contentH = height * zoom.value

    // 允许左右/上下保留舒适留白，但始终保持画布部分可见
    const maxX = Math.max(EDGE_MARGIN, (rect.width - contentW) / 2 + 80)
    const minX = Math.min(EDGE_MARGIN, rect.width - contentW - EDGE_MARGIN - 80)
    const maxY = Math.max(EDGE_MARGIN, (rect.height - contentH) / 2 + 80)
    const minY = Math.min(
      EDGE_MARGIN,
      rect.height - contentH - EDGE_MARGIN - 120
    )

    panX.value = Math.round(Math.min(maxX, Math.max(minX, panX.value)))
    panY.value = Math.round(Math.min(maxY, Math.max(minY, panY.value)))
  }

  function setZoom(value: number) {
    zoom.value = clampZoom(value)
    clampPan()
  }

  function zoomAt(clientX: number, clientY: number, factor: number) {
    const viewport = options.viewport.value
    if (!viewport) return
    const rect = viewport.getBoundingClientRect()
    const nextZoom = clampZoom(zoom.value * factor)
    if (nextZoom === zoom.value) return
    const offsetX = clientX - rect.left
    const offsetY = clientY - rect.top
    const worldX = (offsetX - panX.value) / zoom.value
    const worldY = (offsetY - panY.value) / zoom.value
    zoom.value = nextZoom
    panX.value = Math.round(offsetX - worldX * nextZoom)
    panY.value = Math.round(offsetY - worldY * nextZoom)
    clampPan()
  }

  function zoomIn() {
    const viewport = options.viewport.value
    if (!viewport) return setZoom(zoom.value * 1.15)
    const rect = viewport.getBoundingClientRect()
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 1.15)
  }

  function zoomOut() {
    const viewport = options.viewport.value
    if (!viewport) return setZoom(zoom.value / 1.15)
    const rect = viewport.getBoundingClientRect()
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 1 / 1.15)
  }

  function resetZoom() {
    zoom.value = 1
    center()
  }

  function center() {
    const viewport = options.viewport.value
    if (!viewport) return
    const rect = viewport.getBoundingClientRect()
    const { width, height } = measureContent()
    if (!rect.width || !rect.height || !width || !height) return
    const contentW = width * zoom.value
    const contentH = height * zoom.value
    panX.value = Math.round(
      contentW < rect.width ? (rect.width - contentW) / 2 : EDGE_MARGIN
    )
    panY.value = Math.round(
      contentH < rect.height ? (rect.height - contentH) / 2 : EDGE_MARGIN
    )
  }

  function fit() {
    const viewport = options.viewport.value
    if (!viewport) return
    const rect = viewport.getBoundingClientRect()
    const { width, height } = measureContent()
    if (!rect.width || !rect.height || !width || !height) return
    const padding = EDGE_MARGIN * 2
    const nextZoom = clampZoom(
      Math.min(
        (rect.width - padding) / width,
        (rect.height - padding) / height,
        1
      )
    )
    zoom.value = nextZoom
    center()
  }

  function handleWheel(event: WheelEvent) {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault()
      const factor = event.deltaY > 0 ? 0.92 : 1.08
      zoomAt(event.clientX, event.clientY, factor)
      return
    }
    const target = event.target instanceof Element ? event.target : null
    const innerScroll = target?.closest(
      '.lc-device-frame__viewport.is-scrollable'
    )
    if (innerScroll && innerScroll.scrollHeight > innerScroll.clientHeight) {
      return
    }
    event.preventDefault()
    panX.value -= event.deltaX
    panY.value -= event.deltaY
    clampPan()
  }

  function startPan(event: PointerEvent) {
    panning.value = true
    panOrigin.x = event.clientX
    panOrigin.y = event.clientY
    panOrigin.panX = panX.value
    panOrigin.panY = panY.value
  }

  function updatePan(event: PointerEvent) {
    if (!panning.value) return
    panX.value = panOrigin.panX + (event.clientX - panOrigin.x)
    panY.value = panOrigin.panY + (event.clientY - panOrigin.y)
    clampPan()
  }

  function endPan() {
    panning.value = false
  }

  const stageStyle = computed<CSSProperties>(
    () =>
      ({
        transform: `translate3d(${panX.value}px, ${panY.value}px, 0) scale(${zoom.value})`,
        transformOrigin: '0 0',
        '--lc-zoom': zoom.value,
      }) as CSSProperties
  )

  onMounted(() => {
    requestAnimationFrame(() => fit())
  })

  return {
    zoom,
    panX,
    panY,
    showGrid,
    panning,
    zoomIn,
    zoomOut,
    resetZoom,
    setZoom,
    zoomAt,
    handleWheel,
    fit,
    center,
    startPan,
    updatePan,
    endPan,
    stageStyle,
  }
}
