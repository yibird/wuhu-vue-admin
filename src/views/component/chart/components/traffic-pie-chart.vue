<template>
  <Chart :option="option" :loading="loading" />
</template>

<script lang="ts" setup>
import {
  Chart,
  createChartLegend,
  createChartTooltip,
  useChartOptions,
} from '@/components/chart'

interface PieItem {
  name: string
  value: number
}

const props = withDefaults(
  defineProps<{
    data: PieItem[]
    loading?: boolean
  }>(),
  { loading: false }
)

const option = useChartOptions((theme) => ({
  tooltip: createChartTooltip(theme, {
    trigger: 'item',
    formatter: '{b}: {c} ({d}%)',
  }),
  legend: createChartLegend(theme, { bottom: 0 }),
  series: [
    {
      name: '流量来源',
      type: 'pie',
      radius: ['46%', '70%'],
      center: ['50%', '44%'],
      avoidLabelOverlap: true,
      label: { show: false },
      labelLine: { show: false },
      itemStyle: {
        borderColor: theme.surface,
        borderRadius: 6,
        borderWidth: 2,
      },
      data: props.data,
    },
  ],
}))
</script>
