import type { ChartTheme } from './types'
import type {
  GridComponentOption,
  LegendComponentOption,
  TooltipComponentOption,
  XAXisComponentOption,
  YAXisComponentOption,
} from 'echarts'

type CategoryAxisOption = Extract<XAXisComponentOption, { type?: 'category' }>
type ValueAxisOption = Extract<YAXisComponentOption, { type?: 'value' }>

export type CategoryAxisOptions = Partial<CategoryAxisOption>
export type ValueAxisOptions = Partial<ValueAxisOption>

/**
 * 图表网格默认配置
 */
export function createChartGrid(
  overrides: GridComponentOption = {}
): GridComponentOption {
  return {
    top: 24,
    right: 16,
    bottom: 24,
    left: 8,
    containLabel: true,
    ...overrides,
  }
}

/**
 * 图表 Tooltip 默认配置
 */
export function createChartTooltip(
  theme: ChartTheme,
  overrides: TooltipComponentOption = {}
): TooltipComponentOption {
  return {
    trigger: 'axis',
    confine: true,
    ...theme.tooltip,
    ...overrides,
    textStyle: {
      ...theme.tooltip.textStyle,
      ...overrides.textStyle,
    },
  }
}

/**
 * 图表图例默认配置
 */
export function createChartLegend(
  theme: ChartTheme,
  overrides: LegendComponentOption = {}
): LegendComponentOption {
  return {
    icon: 'circle',
    itemHeight: 8,
    itemWidth: 8,
    ...overrides,
    textStyle: {
      color: theme.text.secondary,
      ...overrides.textStyle,
    },
  }
}

/**
 * 类目轴默认配置
 */
export function createCategoryAxis(
  theme: ChartTheme,
  data: Array<string | number>,
  options: CategoryAxisOptions = {}
): CategoryAxisOption {
  return {
    type: 'category',
    data,
    name: options.name,
    boundaryGap: options.boundaryGap ?? false,
    axisTick: {
      show: false,
      ...options.axisTick,
    },
    axisLine: {
      lineStyle: { color: theme.axisLine },
      ...options.axisLine,
    },
    axisLabel: {
      color: theme.text.secondary,
      ...options.axisLabel,
    },
    splitLine: {
      show: false,
      ...options.splitLine,
    },
  }
}

/**
 * 数值轴默认配置
 */
export function createValueAxis(
  theme: ChartTheme,
  options: ValueAxisOptions = {}
): ValueAxisOption {
  return {
    type: 'value',
    min: options.min,
    max: options.max,
    splitNumber: options.splitNumber,
    scale: options.scale,
    axisTick: {
      show: false,
      ...options.axisTick,
    },
    axisLine: {
      show: false,
      ...options.axisLine,
    },
    axisLabel: {
      color: theme.text.secondary,
      ...options.axisLabel,
    },
    splitLine: {
      lineStyle: { color: theme.splitLine },
      ...options.splitLine,
    },
  }
}
