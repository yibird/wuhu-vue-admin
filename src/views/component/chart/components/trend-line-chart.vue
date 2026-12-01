<template>
  <Chart :option="option" :loading="loading" />
</template>

<script lang="ts" setup>
import {
  Chart,
  createCategoryAxis,
  createChartGrid,
  createChartLegend,
  createChartTooltip,
  createValueAxis,
  formatCompactNumber,
  useChartOptions,
} from '@/components/chart'

interface LineSeries {
  name: string
  data: number[]
}

const props = withDefaults(
  defineProps<{
    labels: string[]
    series: LineSeries[]
    loading?: boolean
  }>(),
  { loading: false }
)

const option = useChartOptions((theme) => ({
  grid: createChartGrid({ top: 38, bottom: 24 }),
  tooltip: createChartTooltip(theme, {
    trigger: 'axis',
    valueFormatter: (value) => formatCompactNumber(Number(value)),
  }),
  legend: createChartLegend(theme, { right: 0, top: 0 }),
  xAxis: createCategoryAxis(theme, props.labels),
  yAxis: createValueAxis(theme, {
    axisLabel: {
      formatter: (value) => formatCompactNumber(Number(value)),
    },
  }),
  series: props.series.map((item, index) => ({
    name: item.name,
    type: 'line',
    smooth: true,
    showSymbol: false,
    lineStyle: { width: 2 },
    areaStyle: index === 0 ? { opacity: 0.12 } : undefined,
    data: item.data,
  })),
}))
</script>
