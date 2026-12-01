import type { Payload, SetOptionOpts } from 'echarts/core'
import type { ShallowRef } from 'vue'
import type { ChartExpose, ChartOption } from '../types'

/**
 * 命令式图表操作
 *
 * 仅用于需要直接访问 ECharts 实例的场景;普通配置更新应通过 option 响应式完成。
 */
export function useChart(
  chartRef: Readonly<ShallowRef<ChartExpose | null | undefined>>
) {
  const instance = computed(() => chartRef.value?.chart)

  const resize = () => {
    chartRef.value?.resize()
  }

  const setOption = (option: ChartOption, opts?: SetOptionOpts) => {
    chartRef.value?.setOption(option, opts)
  }

  const dispatchAction = (payload: Payload) => {
    instance.value?.dispatchAction(payload)
  }

  return {
    instance,
    resize,
    setOption,
    dispatchAction,
  }
}
