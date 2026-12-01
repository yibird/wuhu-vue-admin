import { use } from 'echarts/core'
import type { SetOptionOpts } from 'echarts/core'

type EChartsModule = typeof import('echarts/renderers').CanvasRenderer

/** 图表统一使用 canvas 渲染 */
export const chartInitOptions = { renderer: 'canvas' } as const

/** 选项整体替换,避免残留上一次的 series */
export const chartUpdateOptions = { notMerge: true } satisfies SetOptionOpts

const registeredModules = new Set<EChartsModule>()

/**
 * 按需注册 ECharts 模块
 *
 * 注册会把图表类型与渲染器带进当前 chunk,因此由图表组件在 setup 阶段调用,
 * 首屏不会下载 echarts;重复模块只注册一次。
 */
export function registerChartModules(modules: readonly EChartsModule[]) {
  const pending = modules.filter((module) => !registeredModules.has(module))
  if (!pending.length) return

  use([...pending])
  pending.forEach((module) => registeredModules.add(module))
}
