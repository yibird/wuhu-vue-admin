import { BarChart, LineChart, PieChart } from 'echarts/charts'
import {
  DatasetComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { registerChartModules } from './register'

type EChartsModule = Parameters<typeof registerChartModules>[0][number]

/** 基础图表模块 */
export const basicChartModules: readonly EChartsModule[] = [
  CanvasRenderer,
  BarChart,
  LineChart,
  PieChart,
  DatasetComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
]
