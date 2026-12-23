import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import type { Ref } from 'vue'

export interface UsePanelResizeOptions {
  /**
   * @desc 外层三栏壳体容器引用
   */
  shellRef: Ref<HTMLElement | null>
  /**
   * @desc 左侧栏默认宽度
   * @default 288
   */
  defaultLeftWidth?: number
  /**
   * @desc 右侧栏默认宽度
   * @default 320
   */
  defaultRightWidth?: number
  /**
   * @desc 左侧栏最小宽度（拖拽与窄屏自动收敛均不低于该值）
   * @default 272
   */
  minLeftWidth?: number
  /**
   * @desc 左侧栏最大宽度
   * @default 440
   */
  maxLeftWidth?: number
  /**
   * @desc 右侧栏最小宽度（拖拽与窄屏自动收敛均不低于该值）
   * @default 300
   */
  minRightWidth?: number
  /**
   * @desc 右侧栏最大宽度
   * @default 460
   */
  maxRightWidth?: number
  /**
   * @desc 中间画布保留的最小宽度
   * @default 400
   */
  minCenterWidth?: number
  /**
   * @desc 三栏并排所需的最小容器宽度，低于该值改为画布独占 + 侧栏浮层
   * @default 1120
   */
  compactBreakpoint?: number
}

/**
 * 三栏工作台左右侧栏拖拽调宽与窄屏自适应收敛
 */
export function usePanelResize(options: UsePanelResizeOptions) {
  const {
    shellRef,
    defaultLeftWidth = 288,
    defaultRightWidth = 320,
    minLeftWidth = 272,
    maxLeftWidth = 440,
    minRightWidth = 300,
    maxRightWidth = 460,
    minCenterWidth = 400,
    compactBreakpoint = 1120,
  } = options

  const shellWidth = shallowRef(1280)
  const leftWidth = shallowRef(defaultLeftWidth)
  const rightWidth = shallowRef(defaultRightWidth)
  const resizingSide = shallowRef<'left' | 'right' | null>(null)

  let resizeObserver: ResizeObserver | null = null
  let dragStartX = 0
  let dragStartWidth = 0

  const effectiveWidths = computed(() => {
    const total = shellWidth.value
    const availableForSides = Math.max(
      minLeftWidth + minRightWidth,
      total - minCenterWidth
    )
    const desiredLeft = leftWidth.value
    const desiredRight = rightWidth.value
    const desiredSum = desiredLeft + desiredRight

    if (desiredSum <= availableForSides) {
      return { left: desiredLeft, right: desiredRight }
    }

    const ratio = availableForSides / desiredSum
    const left = Math.max(minLeftWidth, Math.round(desiredLeft * ratio))
    const right = Math.max(minRightWidth, Math.round(availableForSides - left))
    return { left, right }
  })

  /**
   * 容器宽度不足以并排容纳三栏时降级为画布独占，侧栏改为浮层
   */
  const isCompact = computed(() => shellWidth.value < compactBreakpoint)

  const shellGridStyle = computed(() =>
    isCompact.value
      ? { gridTemplateColumns: 'minmax(0, 1fr)' }
      : {
          gridTemplateColumns: `${effectiveWidths.value.left}px minmax(0, 1fr) ${effectiveWidths.value.right}px`,
        }
  )

  function onResizeMove(event: PointerEvent) {
    const side = resizingSide.value
    if (!side) return
    const delta = event.clientX - dragStartX
    const containerWidth = shellRef.value?.clientWidth ?? shellWidth.value

    if (side === 'left') {
      const maxAllowed = Math.max(
        minLeftWidth,
        Math.min(
          maxLeftWidth,
          containerWidth - rightWidth.value - minCenterWidth
        )
      )
      leftWidth.value = Math.round(
        Math.max(minLeftWidth, Math.min(maxAllowed, dragStartWidth + delta))
      )
    } else {
      const maxAllowed = Math.max(
        minRightWidth,
        Math.min(
          maxRightWidth,
          containerWidth - leftWidth.value - minCenterWidth
        )
      )
      rightWidth.value = Math.round(
        Math.max(minRightWidth, Math.min(maxAllowed, dragStartWidth - delta))
      )
    }
  }

  function stopResize() {
    if (!resizingSide.value) return
    resizingSide.value = null
    window.removeEventListener('pointermove', onResizeMove)
    window.removeEventListener('pointerup', stopResize)
    window.removeEventListener('pointercancel', stopResize)
  }

  function startResize(side: 'left' | 'right', event: PointerEvent) {
    event.preventDefault()
    resizingSide.value = side
    dragStartX = event.clientX
    dragStartWidth = side === 'left' ? leftWidth.value : rightWidth.value
    window.addEventListener('pointermove', onResizeMove)
    window.addEventListener('pointerup', stopResize)
    window.addEventListener('pointercancel', stopResize)
  }

  function resetSideWidth(side: 'left' | 'right') {
    if (side === 'left') leftWidth.value = defaultLeftWidth
    else rightWidth.value = defaultRightWidth
  }

  onMounted(() => {
    const el = shellRef.value
    if (!el) return
    shellWidth.value = el.clientWidth || 1280
    resizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width
      if (width && width > 0) shellWidth.value = width
    })
    resizeObserver.observe(el)
  })

  onBeforeUnmount(() => {
    stopResize()
    resizeObserver?.disconnect()
    resizeObserver = null
  })

  return {
    resizingSide,
    isCompact,
    shellGridStyle,
    startResize,
    resetSideWidth,
  }
}
