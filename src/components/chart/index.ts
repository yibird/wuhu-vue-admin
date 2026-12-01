export const BasicChart = defineAsyncComponent(() => import('./src/basic.vue'))
export const Chart = defineAsyncComponent(() => import('./src/index.vue'))

export {
  formatCompactNumber,
  formatCurrency,
  formatDateLabel,
  formatPercent,
} from './src/format'
export {
  createCategoryAxis,
  createChartGrid,
  createChartLegend,
  createChartTooltip,
  createValueAxis,
} from './src/options'
export {
  getCssRgbVar,
  getCssRgbVarAlpha,
  useChart,
  useChartOptions,
  useChartTheme,
  useEChartsTheme,
} from './src/hooks'
export type { ChartOptionBuilder } from './src/hooks'
export type {
  BaseEChartsOption,
  BaseEChartsTooltipOption,
  EChartsPaletteKey,
} from './src/hooks'
export type {
  BasicChartOption,
  ChartExpose,
  ChartOption,
  ChartProps,
  ChartTheme,
} from './src/types'
