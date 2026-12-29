import {
  FONT_FAMILY,
  HEADER_WIDGET,
  LOADING_ADNIMATION,
  LOCALE,
  MENU_MODE,
  PAGE_ANIMATION,
  PAGE_ANIMATION_MODE,
  SIDER_THEME,
  TAB_THEME,
  THEME_MODE,
  type HeaderWidget,
} from '@/constants'

const RGB_TRIPLET_RE = /^\d{1,3}\s+\d{1,3}\s+\d{1,3}$/

/**
 * 校验 "R G B" 通道字符串是否为合法的 0–255 整数三元组
 *
 * @param value 待校验的值
 */
export function isValidRgbTriplet(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!RGB_TRIPLET_RE.test(trimmed)) return false
  return trimmed.split(/\s+/).every((part) => {
    const channel = Number(part)
    return Number.isInteger(channel) && channel >= 0 && channel <= 255
  })
}

export const APP_CONFIG_ENUMS: Readonly<Record<string, ReadonlySet<string>>> = {
  'app.themeMode': new Set<string>(Object.values(THEME_MODE)),
  'app.menuMode': new Set<string>(Object.values(MENU_MODE)),
  'app.locale': new Set<string>(Object.values(LOCALE)),
  'app.font.family': new Set<string>(Object.values(FONT_FAMILY)),
  'sider.theme': new Set<string>(Object.values(SIDER_THEME)),
  'tabs.theme': new Set<string>(Object.values(TAB_THEME)),
  'animation.loadingAnimation': new Set<string>(
    Object.values(LOADING_ADNIMATION)
  ),
  'animation.pageAnimation': new Set<string>(Object.values(PAGE_ANIMATION)),
  'animation.pageAnimationMode': new Set<string>(
    Object.values(PAGE_ANIMATION_MODE)
  ),
}

export const APP_CONFIG_NUMBER_RANGES: Readonly<
  Record<string, readonly [min: number, max: number]>
> = {
  'sider.width': [100, 360],
  'sider.collapsedWidth': [50, 80],
  'app.borderRadius': [0, 20],
  'app.pageCacheMax': [1, 50],
}

export const VALID_HEADER_WIDGETS = new Set<string>(
  Object.values(HEADER_WIDGET)
)

/**
 * 判断数字是否落在指定闭区间内
 *
 * @param value 待校验数字
 * @param range [最小值, 最大值]
 */
export function isNumberInRange(
  value: unknown,
  [min, max]: readonly [number, number]
): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  )
}

/**
 * 过滤非法或重复的头部小部件 key
 *
 * @param widgets 原始小部件列表
 */
export function sanitizeHeaderWidgets(
  widgets: readonly unknown[]
): HeaderWidget[] {
  const seen = new Set<string>()
  const result: HeaderWidget[] = []
  for (const item of widgets) {
    if (
      typeof item !== 'string' ||
      !VALID_HEADER_WIDGETS.has(item) ||
      seen.has(item)
    ) {
      continue
    }
    seen.add(item)
    result.push(item as HeaderWidget)
  }
  return result
}
