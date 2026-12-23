import { createSharedComposable } from '@vueuse/core'
import { THEME_MODE } from '@/constants'
import { useTheme } from '@/theme'
import type { ChartTheme } from '../types'

/**
 * 语义色之外补充的数据可视化配色
 *
 * UI 主题只提供主色与状态色,多系列图表需要额外色相,
 * 集中维护在这里,避免散落到业务组件。
 */
const SUPPLEMENTARY_PALETTE = [
  '#14c9c9',
  '#f759ab',
  '#722ed1',
  '#fa541c',
  '#2f54eb',
] as const

const fallback = {
  light: {
    textMain: 'rgb(17, 24, 39)',
    textSecondary: 'rgb(107, 114, 128)',
    textMuted: 'rgb(148, 163, 184)',
    surface: 'rgb(255, 255, 255)',
    axisLine: 'rgba(148, 163, 184, 0.44)',
    splitLine: 'rgba(148, 163, 184, 0.3)',
    tooltipBg: 'rgba(255, 255, 255, 0.96)',
    tooltipBorder: 'rgb(218, 223, 230)',
  },
  dark: {
    textMain: 'rgb(255, 255, 255)',
    textSecondary: 'rgb(173, 173, 173)',
    textMuted: 'rgb(126, 126, 126)',
    surface: 'rgb(20, 20, 20)',
    axisLine: 'rgba(255, 255, 255, 0.34)',
    splitLine: 'rgba(255, 255, 255, 0.18)',
    tooltipBg: 'rgba(31, 31, 31, 0.96)',
    tooltipBorder: 'rgb(66, 66, 66)',
  },
} as const

function getCssVarValue(name: string) {
  if (typeof window === 'undefined') return ''

  return window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
}

function getRgbChannels(value: string) {
  const channels = value
    .replace(/\//g, ' ')
    .split(/[\s,]+/)
    .filter(Boolean)

  const [red, green, blue] = channels
  if (!red || !green || !blue) return null

  return `${red}, ${green}, ${blue}`
}

/**
 * 读取 RGB 通道变量并转为完整颜色
 *
 * @param name CSS 变量名,值为 "R G B" 通道串
 * @param fallback 变量缺失时的兜底颜色
 */
export function getCssRgbVar(name: string, fallback: string) {
  const channels = getRgbChannels(getCssVarValue(name))
  return channels ? `rgb(${channels})` : fallback
}

/**
 * 读取 RGB 通道变量并附加透明度
 *
 * @param name CSS 变量名,值为 "R G B" 通道串
 * @param alpha 透明度,0 - 1
 * @param fallback 变量缺失时的兜底颜色
 */
export function getCssRgbVarAlpha(
  name: string,
  alpha: number,
  fallback: string
) {
  const channels = getRgbChannels(getCssVarValue(name))

  return channels ? `rgba(${channels}, ${alpha})` : fallback
}

/**
 * 图表主题
 *
 * 颜色全部来自项目设计 Token;computed 显式依赖 themeMode/themeColor/font,
 * 主题切换或动态主题色变化时图表配置会重新生成,无需注册 ECharts Theme。
 */
export const useChartTheme = createSharedComposable(() => {
  const { themeMode, themeColor, font } = useTheme()

  const theme = computed<ChartTheme>(() => {
    const isDark = themeMode.value === THEME_MODE.Dark
    const mode = isDark ? 'dark' : 'light'
    const fallbackColors = fallback[mode]
    // ECharts / zrender 的 color.parse 仅支持逗号分隔的 rgb(r, g, b),
    // 空格分隔的 CSS4 语法在 hover 高亮 lift() 时会解析失败导致图形变透明消失
    const primaryChannels = getRgbChannels(themeColor.value)
    const primary = primaryChannels
      ? `rgb(${primaryChannels})`
      : 'rgb(22, 119, 255)'

    const textMain = getCssRgbVar('--w-text-main', fallbackColors.textMain)
    const textSecondary = getCssRgbVar(
      '--w-text-secondary',
      fallbackColors.textSecondary
    )
    const textMuted = getCssRgbVar('--w-text-muted', fallbackColors.textMuted)
    const surface = getCssRgbVar('--w-bg-container', fallbackColors.surface)

    const palette = Array.from(
      new Set([
        primary,
        getCssRgbVar('--w-color-success', 'rgb(82, 196, 26)'),
        getCssRgbVar('--w-color-warning', 'rgb(250, 173, 20)'),
        getCssRgbVar('--w-color-error', 'rgb(255, 77, 79)'),
        getCssRgbVar('--w-color-info', 'rgb(22, 119, 255)'),
        ...SUPPLEMENTARY_PALETTE,
      ])
    )

    const tooltipBackground = getCssRgbVarAlpha(
      '--w-bg-overlay',
      isDark ? 0.92 : 0.96,
      fallbackColors.tooltipBg
    )
    const rawFontWeight = font.value?.weight
    const fontWeight =
      typeof rawFontWeight === 'number'
        ? rawFontWeight
        : Number(rawFontWeight) || 400
    const fontFamily = font.value?.stack ?? 'inherit'

    return {
      mode,
      isDark,
      palette,
      surface,
      text: {
        main: textMain,
        secondary: textSecondary,
        muted: textMuted,
      },
      axisLine: getCssRgbVarAlpha(
        '--w-border-regular',
        isDark ? 0.34 : 0.44,
        fallbackColors.axisLine
      ),
      splitLine: getCssRgbVarAlpha(
        '--w-border-regular',
        isDark ? 0.18 : 0.3,
        fallbackColors.splitLine
      ),
      tooltip: {
        backgroundColor: tooltipBackground,
        borderColor: getCssRgbVar(
          '--w-border-regular',
          fallbackColors.tooltipBorder
        ),
        borderWidth: 1,
        extraCssText:
          'box-shadow: var(--w-shadow-overlay); border-radius: 8px;',
        textStyle: {
          color: textMain,
        },
      },
      font: {
        family: fontFamily,
        weight: fontWeight,
      },
      loading: {
        text: '',
        color: primary,
        textColor: textSecondary,
        maskColor: getCssRgbVarAlpha(
          '--w-bg-container',
          isDark ? 0.72 : 0.78,
          fallbackColors.surface
        ),
        fontSize: 12,
        fontFamily,
      },
    }
  })

  return {
    theme,
  }
})
