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

interface BarSeries {
  name: string
  data: number[]
}

const props = withDefaults(
  defineProps<{
    labels: string[]
    series: BarSeries[]
    loading?: boolean
  }>(),
  { loading: false }
)

const option = useChartOptions((theme) => ({
  grid: createChartGrid({ top: 38, bottom: 24 }),
  tooltip: createChartTooltip(theme, {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    valueFormatter: (value) => formatCompactNumber(Number(value)),
  }),
  legend: createChartLegend(theme, { right: 0, top: 0 }),
  xAxis: createCategoryAxis(theme, props.labels, { boundaryGap: true }),
  yAxis: createValueAxis(theme, {
    axisLabel: {
      formatter: (value) => formatCompactNumber(Number(value)),
    },
  }),
  series: props.series.map((item) => ({
    name: item.name,
    type: 'bar',
    barMaxWidth: 18,
    itemStyle: { borderRadius: [6, 6, 0, 0] },
    data: item.data,
  })),
}))
</script>
