<template>
  <div class="w-full rounded-8 bg-container p-8">
    <Chart :option="option as never" :height="height || 280" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Chart } from '@/components/chart'
import { buildCartesianOption } from '../../config/chart-options'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    title?: string
    height?: number
    data?: Record<string, unknown>[]
    xField?: string
    yField?: string
    seriesField?: string
    smooth?: boolean
    showLegend?: boolean
    color?: string
  }>(),
  {
    title: '',
    height: 280,
    data: () => [],
    xField: 'label',
    yField: 'value',
    seriesField: '',
    smooth: true,
    showLegend: true,
    color: '#1677ff',
  }
)

const option = computed(() =>
  buildCartesianOption({
    kind: 'line',
    title: props.title,
    data: props.data,
    xField: props.xField,
    yField: props.yField,
    seriesField: props.seriesField,
    smooth: props.smooth,
    showLegend: props.showLegend,
    color: props.color,
  })
)
</script>
