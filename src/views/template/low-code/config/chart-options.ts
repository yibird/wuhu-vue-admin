export const DEFAULT_CHART_PALETTE = [
  '#1677ff',
  '#13c2c2',
  '#52c41a',
  '#faad14',
  '#722ed1',
  '#eb2f96',
]

export function normalizeChartRows(data: unknown): Record<string, unknown>[] {
  return Array.isArray(data)
    ? data.filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === 'object'
      )
    : []
}

export function buildCartesianOption(params: {
  kind: 'line' | 'bar' | 'area'
  title: string
  data: unknown
  xField: string
  yField: string
  seriesField?: string
  smooth?: boolean
  showLegend?: boolean
  horizontal?: boolean
  color?: string
}) {
  const rows = normalizeChartRows(params.data)
  const xKey = params.xField || 'label'
  const yKey = params.yField || 'value'
  const sKey = params.seriesField?.trim()
  const palette = params.color
    ? [params.color, ...DEFAULT_CHART_PALETTE.filter((c) => c !== params.color)]
    : DEFAULT_CHART_PALETTE

  const categories = [...new Set(rows.map((r) => String(r[xKey] ?? '')))]

  const series = sKey
    ? [...new Set(rows.map((r) => String(r[sKey] ?? '默认')))].map(
        (seriesName, idx) => {
          const color = palette[idx % palette.length]
          return {
            name: seriesName,
            type: params.kind === 'bar' ? 'bar' : 'line',
            smooth: params.kind !== 'bar' ? Boolean(params.smooth) : undefined,
            barMaxWidth: params.kind === 'bar' ? 28 : undefined,
            itemStyle: {
              borderRadius:
                params.kind === 'bar'
                  ? params.horizontal
                    ? [0, 4, 4, 0]
                    : [4, 4, 0, 0]
                  : undefined,
            },
            areaStyle:
              params.kind === 'area'
                ? {
                    opacity: 0.22,
                    color,
                  }
                : undefined,
            data: categories.map((cat) => {
              const hit = rows.find(
                (r) =>
                  String(r[xKey] ?? '') === cat &&
                  String(r[sKey] ?? '默认') === seriesName
              )
              return Number(hit?.[yKey] ?? 0)
            }),
          }
        }
      )
    : [
        {
          name: params.title || '指标',
          type: params.kind === 'bar' ? 'bar' : 'line',
          smooth: params.kind !== 'bar' ? Boolean(params.smooth) : undefined,
          barMaxWidth: params.kind === 'bar' ? 32 : undefined,
          itemStyle: {
            borderRadius:
              params.kind === 'bar'
                ? params.horizontal
                  ? [0, 5, 5, 0]
                  : [5, 5, 0, 0]
                : undefined,
          },
          areaStyle:
            params.kind === 'area'
              ? {
                  opacity: 0.24,
                  color: palette[0],
                }
              : undefined,
          data: rows.map((r) => Number(r[yKey] ?? 0)),
        },
      ]

  const categoryAxis = {
    type: 'category',
    data: categories,
    axisLine: { lineStyle: { color: '#e2e8f0' } },
  }
  const valueAxis = {
    type: 'value',
    splitLine: { lineStyle: { type: 'dashed', color: '#e2e8f0' } },
  }

  return {
    color: palette,
    title: params.title
      ? {
          text: params.title,
          left: 8,
          top: 4,
          textStyle: { fontSize: 13, fontWeight: 600 },
        }
      : undefined,
    tooltip: { trigger: 'axis' },
    legend: params.showLegend ? { bottom: 0, icon: 'circle' } : undefined,
    grid: {
      top: params.title ? 44 : 20,
      right: 20,
      bottom: params.showLegend ? 36 : 24,
      left: 44,
      containLabel: true,
    },
    xAxis: params.horizontal ? valueAxis : categoryAxis,
    yAxis: params.horizontal ? categoryAxis : valueAxis,
    series,
  }
}
