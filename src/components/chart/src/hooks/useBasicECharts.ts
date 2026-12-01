import { INIT_OPTIONS_KEY, UPDATE_OPTIONS_KEY } from 'vue-echarts'
import {
  chartInitOptions,
  chartUpdateOptions,
  registerChartModules,
} from '../register'
import { basicChartModules } from '../basic-modules'

/**
 * 注册首页常用的基础图表模块
 *
 * 仪表盘等页面只使用折线/柱状/饼图,单独注册可以避免加载完整的图表类型集合。
 */
export function useBasicECharts() {
  registerChartModules(basicChartModules)

  provide(INIT_OPTIONS_KEY, chartInitOptions)
  provide(UPDATE_OPTIONS_KEY, chartUpdateOptions)
}
