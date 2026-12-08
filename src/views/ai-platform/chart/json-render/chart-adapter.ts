import { createWidgetChartOption } from '@/views/template/chart-designer/chart-options'
import { useEChartsTheme } from '@/components/chart'

import type { ChartWidget } from '@/views/template/chart-designer/types'
import type { AiChartType } from './catalog'

const DEFAULT_ACCENT_HEX = '#1677ff'

/**
 * 将主题主色统一规范为 6 位 #rrggbb 十六进制色值。
 * chart-designer 的 area / radar 渐变会直接拼接两位十六进制透明通道（如 `${accent}55`），
 * 传入空串或 rgb(...) 会触发 CanvasGradient.addColorStop 解析异常。
 */
function toHexColor(color: string, fallback = DEFAULT_ACCENT_HEX): string {
  const source = color.trim()
  if (/^#[0-9a-f]{6}$/i.test(source)) return source
  if (/^#[0-9a-f]{3}$/i.test(source)) {
    const [, r, g, b] = source
    return `#${r}${r}${g}${g}${b}${b}`
  }

  const channels = source.match(/\d+/g)
  if (channels && channels.length >= 3) {
    const hex = channels
      .slice(0, 3)
      .map((part) =>
        Math.min(255, Math.max(0, Number(part)))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
    return `#${hex}`
  }

  return fallback
}

/**
 * 图表节点声明。
 */
export interface ChartNode {
  /**
   * @desc 图表类型
   */
  type: AiChartType
  /**
   * @desc 类目-数值 数据
   */
  rows: Array<{ label: string; value: number }>
  /**
   * @desc 图表标题
   */
  title?: string
}

/**
 * 把生成式 UI 的图表节点转换为 ECharts 配置。
 * 复用 chart-designer 的选项引擎,从而直接获得全部图表类型与主题联动。
 */
export function useChartAdapter() {
  const { baseChartOption, getEChartsColor } = useEChartsTheme()

  return (node: ChartNode) => {
    const widget: ChartWidget = {
      id: 'ai-chart',
      title: node.title ?? '',
      subtitle: '',
      kind: 'chart',
      chartType: node.type,
      sourceId: 'ai',
      dimension: 'label',
      measure: 'value',
      colSpan: 1,
      rowSpan: 1,
      accent: toHexColor(baseChartOption.value.color[0] ?? ''),
      insight: '',
    }

    return createWidgetChartOption({
      baseOption: baseChartOption.value,
      getColor: getEChartsColor,
      rows: node.rows,
      widget,
    })
  }
}
