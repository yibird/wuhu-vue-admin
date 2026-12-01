import { createSharedComposable } from '@vueuse/core'
import { THEME_MODE } from '@/constants'
import { useTheme } from '@/theme'
import { useChartTheme } from './useChartTheme'
import type { ChartTheme } from '../types'

export type EChartsPaletteKey =
  | 'primaryText'
  | 'secondaryText'
  | 'tertiaryText'
  | 'axisLine'
  | 'splitLine'
  | 'tooltipBg'
  | 'tooltipBorder'
  | 'tooltipText'

type EChartsTheme = typeof THEME_MODE.Light | typeof THEME_MODE.Dark
type EChartsTooltipTrigger = 'axis' | 'item'

export interface BaseEChartsTooltipOption {
  backgroundColor: string
  borderColor: string
  borderWidth: number
  confine: boolean
  extraCssText?: string
  textStyle: {
    color: string
  }
  trigger: EChartsTooltipTrigger
}

export interface BaseEChartsOption {
  backgroundColor: 'transparent'
  color: string[]
  darkMode: boolean
  textStyle: {
    color: string
    fontFamily: string
    fontWeight: number
  }
  tooltip: BaseEChartsTooltipOption
}

export { getCssRgbVar, getCssRgbVarAlpha } from './useChartTheme'

function getPaletteColor(theme: ChartTheme, key: EChartsPaletteKey) {
  switch (key) {
    case 'primaryText':
    case 'tooltipText':
      return theme.text.main
    case 'secondaryText':
      return theme.text.secondary
    case 'tertiaryText':
      return theme.text.muted
    case 'axisLine':
      return theme.axisLine
    case 'splitLine':
      return theme.splitLine
    case 'tooltipBg':
      return theme.tooltip.backgroundColor
    case 'tooltipBorder':
      return theme.tooltip.borderColor
  }
}

/**
 * 旧版图表主题接口
 *
 * 保留给已经按 baseChartOption + getEChartsColor 组织的业务图表使用,
 * 新代码优先使用 useChartTheme / useChartOptions。
 */
export const useEChartsTheme = createSharedComposable(() => {
  const { themeColor } = useTheme()
  const { theme } = useChartTheme()

  const colorPalette = computed(() => theme.value.palette)
  const EChartsTheme = computed<EChartsTheme>(() =>
    theme.value.isDark ? THEME_MODE.Dark : THEME_MODE.Light
  )

  const baseChartOption = computed<BaseEChartsOption>(() => {
    const current = theme.value

    return {
      backgroundColor: 'transparent',
      color: current.palette,
      darkMode: current.isDark,
      textStyle: {
        color: current.text.secondary,
        fontFamily: current.font.family,
        fontWeight: current.font.weight,
      },
      tooltip: {
        ...current.tooltip,
        confine: true,
        trigger: 'axis',
      },
    }
  })

  const getEChartsColor = (key: EChartsPaletteKey) =>
    getPaletteColor(theme.value, key)

  return {
    baseChartOption,
    colorPalette,
    EChartsTheme,
    getEChartsColor,
    themeColor,
  }
})
