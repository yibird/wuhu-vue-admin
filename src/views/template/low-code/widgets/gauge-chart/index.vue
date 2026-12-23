<template>
  <div class="w-full rounded-8 bg-container p-8">
    <Chart :option="option as never" :height="height || 260" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Chart } from '@/components/chart'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    title?: string
    value?: number
    max?: number
    unit?: string
    height?: number
    color?: string
  }>(),
  {
    title: 'SLA 达成率',
    value: 86,
    max: 100,
    unit: '%',
    height: 260,
    color: '#1677ff',
  }
)

const option = computed(() => ({
  series: [
    {
      type: 'gauge',
      min: 0,
      max: props.max || 100,
      progress: { show: true, width: 12, itemStyle: { color: props.color } },
      axisLine: { lineStyle: { width: 12 } },
      axisTick: { show: false },
      splitLine: { length: 8, lineStyle: { width: 1.5, color: '#94a3b8' } },
      axisLabel: { distance: 16, fontSize: 11 },
      title: { offsetCenter: [0, '68%'], fontSize: 13 },
      detail: {
        valueAnimation: true,
        fontSize: 22,
        fontWeight: 700,
        offsetCenter: [0, '38%'],
        formatter: `{value}${props.unit ?? ''}`,
      },
      data: [{ value: Number(props.value ?? 0), name: props.title }],
    },
  ],
}))
</script>
