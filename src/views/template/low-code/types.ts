import type { LayoutMode } from './core/schema/types'
import type { DeviceKind } from './core/runtime/style'

export type DesignerDevice = DeviceKind

export interface DevicePreset {
  value: DesignerDevice
  label: string
  icon: string
  width: number
  height: number
}

export const DEVICE_PRESETS: DevicePreset[] = [
  {
    value: 'pc',
    label: 'PC',
    icon: 'i-lucide:monitor',
    width: 1440,
    height: 900,
  },
  {
    value: 'tablet',
    label: '平板',
    icon: 'i-lucide:tablet',
    width: 768,
    height: 1024,
  },
  {
    value: 'mobile',
    label: '移动端',
    icon: 'i-lucide:smartphone',
    width: 390,
    height: 844,
  },
  {
    value: 'custom',
    label: '自定义',
    icon: 'i-lucide:sliders-horizontal',
    width: 1280,
    height: 800,
  },
]

export interface StageRect {
  x: number
  y: number
  width: number
  height: number
}

export interface DropTarget {
  parentId: string
  parentLabel: string
  index: number
  layout: LayoutMode
  indicator: {
    x: number
    y: number
    length: number
    direction: 'horizontal' | 'vertical'
  }
  containerRect: StageRect
  allowed: boolean
  reason?: string
}

export interface GuideLine {
  id: string
  orientation: 'vertical' | 'horizontal'
  position: number
  start: number
  end: number
  type: 'edge' | 'center' | 'spacing'
}

export interface DragState {
  ids: string[]
  startX: number
  startY: number
  active: boolean
  target: DropTarget | null
  free: { left: number; top: number } | null
  freeSize?: { width: number; height: number }
}

export interface MarqueeState {
  active: boolean
  startX: number
  startY: number
  currentX: number
  currentY: number
}

export interface ResizeState {
  id: string
  handle: string
  startX: number
  startY: number
  width: number
  height: number
  left: number
  top: number
  isFree: boolean
}

export interface ContextMenuState {
  open: boolean
  x: number
  y: number
  nodeId?: string
}
