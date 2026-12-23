<template>
  <div class="w-full rounded-8 bg-container p-8">
    <Chart :option="option as never" :height="height || 280" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Chart } from '@/components/chart'
import {
  DEFAULT_CHART_PALETTE,
  normalizeChartRows,
} from '../../config/chart-options'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    title?: string
    height?: number
    data?: Record<string, unknown>[]
    nameField?: string
    valueField?: string
    donut?: boolean
    showLegend?: boolean
  }>(),
  {
    title: '占比分布',
    height: 280,
    data: () => [],
    nameField: 'name',
    valueField: 'value',
    donut: true,
    showLegend: true,
  }
)

const option = computed(() => {
  const rows = normalizeChartRows(props.data)
  const nKey = props.nameField || 'name'
  const vKey = props.valueField || 'value'
  return {
    color: DEFAULT_CHART_PALETTE,
    title: props.title
      ? {
          text: props.title,
          left: 8,
          top: 4,
          textStyle: { fontSize: 13, fontWeight: 600 },
        }
      : undefined,
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: props.showLegend ? { bottom: 0, icon: 'circle' } : undefined,
    series: [
      {
        name: props.title || '分布',
        type: 'pie',
        radius: props.donut ? ['44%', '70%'] : '68%',
        center: ['50%', props.showLegend ? '46%' : '52%'],
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { formatter: '{b} {d}%' },
        data: rows.map((r) => ({
          name: String(r[nKey] ?? ''),
          value: Number(r[vKey] ?? 0),
        })),
      },
    ],
  }
})
</script>
