import type { CSSProperties } from 'vue'
import type {
  Breakpoint,
  ComponentSchema,
  FlatNodeRecord,
  LayoutMode,
  StyleSchema,
} from '../schema/types'

export type DeviceKind = 'pc' | 'tablet' | 'mobile' | 'custom'

const JUSTIFY_MAP: Record<string, CSSProperties['justifyContent']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
}

const ALIGN_MAP: Record<string, CSSProperties['alignItems']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
}

function px(value: string | number | undefined) {
  if (value === undefined || value === '') return undefined
  return typeof value === 'number' ? `${value}px` : value
}

function getBreakpoint(device: DeviceKind): Breakpoint | undefined {
  if (device === 'tablet') return 'tablet'
  if (device === 'mobile') return 'mobile'
  return undefined
}

/**
 * 合并断点覆写样式
 */
export function mergeStyle(
  style: StyleSchema | undefined,
  device: DeviceKind
): StyleSchema {
  if (!style) return {}
  const breakpoint = getBreakpoint(device)
  if (!breakpoint) return style
  const override = style.responsive?.[breakpoint]
  return override ? { ...style, ...override } : style
}

/**
 * 窄屏设备自动收敛默认布局，避免 PC 端多列栅格在移动端溢出
 */
function applyResponsiveDefaults(
  style: StyleSchema,
  device: DeviceKind
): StyleSchema {
  const breakpoint = getBreakpoint(device)
  if (!breakpoint) return style

  const override = style.responsive?.[breakpoint] ?? {}
  const layout = style.layout ?? 'block'
  const next: StyleSchema = { ...style }

  if (layout === 'grid' && override.columns === undefined) {
    const maxColumns = breakpoint === 'mobile' ? 1 : 2
    next.columns = Math.max(1, Math.min(next.columns ?? 2, maxColumns))
  }

  if (
    layout === 'flex' &&
    (next.direction ?? 'column') === 'row' &&
    override.wrap === undefined
  ) {
    next.wrap = true
  }

  return next
}

export function getLayout(style: StyleSchema | undefined): LayoutMode {
  return style?.layout ?? 'block'
}

export interface ResolveStyleOptions {
  device: DeviceKind
  parentLayout?: LayoutMode
  parentDirection?: 'row' | 'column'
  parentColumns?: number
  isContainer?: boolean
}

/**
 * 将 StyleSchema 转换为标准 CSSProperties
 */
export function resolveNodeStyle(
  node: Pick<ComponentSchema | FlatNodeRecord, 'style'>,
  options: ResolveStyleOptions
): CSSProperties {
  const style = applyResponsiveDefaults(
    mergeStyle(node.style, options.device),
    options.device
  )
  const css: CSSProperties = {}
  const layout = getLayout(style)

  // 尺寸
  if (style.width !== undefined) {
    css.width = px(style.width)
  } else if (options.isContainer) {
    if (options.parentLayout === 'flex' && options.parentDirection === 'row') {
      css.flex = '1 1 0'
      css.minWidth = 0
    } else {
      css.width = '100%'
    }
  }
  if (style.height !== undefined) css.height = px(style.height)
  if (style.minWidth !== undefined) css.minWidth = px(style.minWidth)
  if (style.maxWidth !== undefined) css.maxWidth = px(style.maxWidth)
  if (style.minHeight !== undefined) css.minHeight = px(style.minHeight)
  if (style.maxHeight !== undefined) css.maxHeight = px(style.maxHeight)

  if (style.maxWidth === undefined && options.parentLayout !== 'free') {
    css.maxWidth = '100%'
  }

  // 间距
  if (style.padding !== undefined) css.padding = px(style.padding)
  if (style.margin !== undefined) css.margin = px(style.margin)
  if (style.gap !== undefined) css.gap = px(style.gap)

  // 自身作为容器的布局
  if (layout === 'flex') {
    css.display = 'flex'
    css.flexDirection = style.direction ?? 'column'
    css.alignItems = style.align ? ALIGN_MAP[style.align] : 'stretch'
    if (style.justify) css.justifyContent = JUSTIFY_MAP[style.justify]
    css.flexWrap = style.wrap ? 'wrap' : 'nowrap'
  } else if (layout === 'grid') {
    css.display = 'grid'
    const columns = Math.max(1, style.columns ?? 2)
    css.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`
    if (style.align) css.alignItems = ALIGN_MAP[style.align]
  } else if (layout === 'free') {
    css.position = 'relative'
  }

  // 作为 Grid 容器的子节点支持跨列（span）
  if (style.span && options.parentLayout === 'grid') {
    const maxSpan = options.parentColumns ?? 12
    css.gridColumn = `span ${Math.max(1, Math.min(style.span, maxSpan))}`
  }

  // 自由布局定位
  if (style.position === 'absolute') {
    css.position = 'absolute'
    if (style.left !== undefined) css.left = px(style.left)
    if (style.top !== undefined) css.top = px(style.top)
    if (style.zIndex !== undefined) css.zIndex = style.zIndex
  } else if (options.parentLayout === 'free' && !style.position) {
    css.position = 'absolute'
    css.left = px(style.left ?? 0)
    css.top = px(style.top ?? 0)
    if (style.zIndex !== undefined) css.zIndex = style.zIndex
  }

  // 外观
  if (style.background) css.background = style.background
  if (style.color) css.color = style.color
  if (style.fontSize !== undefined) css.fontSize = px(style.fontSize)
  if (style.fontWeight !== undefined) css.fontWeight = style.fontWeight
  if (style.textAlign) css.textAlign = style.textAlign
  if (style.borderWidth !== undefined) {
    css.borderWidth = px(style.borderWidth)
    if (!style.borderStyle && style.borderWidth > 0) {
      css.borderStyle = 'solid'
    }
  }
  if (style.borderStyle) css.borderStyle = style.borderStyle
  if (style.borderColor) css.borderColor = style.borderColor
  if (style.borderRadius !== undefined) {
    css.borderRadius = px(style.borderRadius)
  }
  if (style.shadow) css.boxShadow = style.shadow
  if (style.opacity !== undefined) css.opacity = style.opacity
  if (style.overflow) css.overflow = style.overflow
  if (style.zIndex !== undefined && css.position) css.zIndex = style.zIndex

  // 合并节点自定义内联 CSS 声明（如 `backdrop-filter: blur(8px);`）
  if (style.customCss) {
    Object.assign(css, parseInlineCssDeclarations(style.customCss))
  }

  return css
}

/**
 * 将简单的 CSS 声明文本安全解析为 CSSProperties（忽略不安全协议）
 */
export function parseInlineCssDeclarations(cssText: string): CSSProperties {
  const result: Record<string, string> = {}
  const cleaned = cssText.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const part of cleaned.split(';')) {
    const idx = part.indexOf(':')
    if (idx <= 0) continue
    const rawProp = part.slice(0, idx).trim()
    const rawVal = part.slice(idx + 1).trim()
    if (!rawProp || !rawVal) continue
    if (/javascript:|expression\s*\(/i.test(rawVal)) continue
    const camelProp = rawProp.startsWith('--')
      ? rawProp
      : rawProp.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())
    result[camelProp] = rawVal
  }
  return result as CSSProperties
}

/**
 * 提取节点自定义类名
 */
export function resolveNodeClassName(
  node: Pick<ComponentSchema | FlatNodeRecord, 'style'>,
  device: DeviceKind
): string | undefined {
  const merged = mergeStyle(node.style, device)
  return merged.className?.trim() || undefined
}
