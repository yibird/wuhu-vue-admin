import { createChartTooltip } from '../options'
import { useChartTheme } from './useChartTheme'
import type { ChartOption, ChartTheme } from '../types'

export type ChartOptionBuilder = (theme: ChartTheme) => ChartOption

/**
 * 组合主题默认配置与业务图表配置
 *
 * 业务配置在 computed 内生成,依赖变化时只重建配置对象,
 * 不会对大型 Option 做深层响应式代理。
 */
export function useChartOptions(build: ChartOptionBuilder) {
  const { theme } = useChartTheme()

  return computed<ChartOption>(() => {
    const current = theme.value
    const option = build(current)

    return {
      backgroundColor: 'transparent',
      color: current.palette,
      darkMode: current.isDark,
      tooltip: option.tooltip ?? createChartTooltip(current),
      ...option,
      textStyle: option.textStyle ?? {
        color: current.text.secondary,
        fontFamily: current.font.family,
        fontWeight: current.font.weight,
      },
    }
  })
}
