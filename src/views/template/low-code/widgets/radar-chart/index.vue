<template>
  <div class="w-full rounded-8 bg-container p-8">
    <Chart :option="option as never" :height="height || 280" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Chart } from '@/components/chart'
import { normalizeChartRows } from '../../config/chart-options'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    title?: string
    height?: number
    data?: { name: string; value: number; max?: number }[]
    color?: string
  }>(),
  {
    title: '综合能力雷达',
    height: 280,
    data: () => [],
    color: '#1677ff',
  }
)

const option = computed(() => {
  const rows = normalizeChartRows(props.data)
  return {
    color: [props.color || '#1677ff'],
    title: props.title
      ? {
          text: props.title,
          left: 8,
          top: 4,
          textStyle: { fontSize: 13, fontWeight: 600 },
        }
      : undefined,
    tooltip: {},
    radar: {
      radius: '62%',
      center: ['50%', '56%'],
      indicator: rows.map((r) => ({
        name: String(r.name ?? ''),
        max: Number(r.max ?? 100),
      })),
    },
    series: [
      {
        type: 'radar',
        areaStyle: { opacity: 0.22 },
        data: [
          {
            value: rows.map((r) => Number(r.value ?? 0)),
            name: props.title || '评分',
          },
        ],
      },
    ],
  }
})
</script>
