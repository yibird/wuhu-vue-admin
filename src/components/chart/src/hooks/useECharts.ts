import { INIT_OPTIONS_KEY, UPDATE_OPTIONS_KEY } from 'vue-echarts'
import {
  chartInitOptions,
  chartUpdateOptions,
  registerChartModules,
} from '../register'
import { fullChartModules } from '../full-modules'

/**
 * 注册完整图表模块并注入图表默认选项
 *
 * 必须在 VChart 初始化图表之前调用,重复调用不会重复注册。
 */
export function useECharts() {
  registerChartModules(fullChartModules)

  provide(INIT_OPTIONS_KEY, chartInitOptions)
  provide(UPDATE_OPTIONS_KEY, chartUpdateOptions)
}
