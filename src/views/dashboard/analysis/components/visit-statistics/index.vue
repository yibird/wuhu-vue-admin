<template>
  <Card class="page-enter page-enter--4" title="最近访问">
    <template #extra>
      <a-select
        v-model:value="selectedRange"
        :options="rangeOptions"
        class="w-120"
        aria-label="选择访问时间范围"
      />
    </template>
    <a-skeleton :loading="props.loading" active :paragraph="{ rows: 6 }">
      <div class="h-380 w-full p-12 max-md:h-260">
        <BasicChart
          :option="chartOption"
          :theme="EChartsTheme"
          autoresize
          class="full min-h-0"
        />
      </div>
    </a-skeleton>
  </Card>
</template>

<script lang="ts" setup>
import dayjs from 'dayjs'
import { Card } from '@/components'
import { BasicChart } from '@/components/chart'
import {
  getCssRgbVar,
  getCssRgbVarAlpha,
  useEChartsTheme,
} from '@/components/chart'
import type { EChartsCoreOption } from 'echarts/core'

type VisitRange =
  | 'today'
  | 'yesterday'
  | '3d'
  | '7d'
  | '30d'
  | '90d'
  | '180d'
  | '365d'

interface VisitPoint {
  label: string
  value: number
}

const props = withDefaults(defineProps<{ loading?: boolean }>(), {
  loading: false,
})

const rangeOptions: Array<{ label: string; value: VisitRange }> = [
  { label: '今天', value: 'today' },
  { label: '昨天', value: 'yesterday' },
  { label: '近三天', value: '3d' },
  { label: '近一星期', value: '7d' },
  { label: '近一月', value: '30d' },
  { label: '近三月', value: '90d' },
  { label: '近半年', value: '180d' },
  { label: '近一年', value: '365d' },
]

const selectedRange = shallowRef<VisitRange>('7d')

const RANGE_VALUES: Record<VisitRange, number[]> = {
  today: [8, 4, 6, 19, 46, 82, 68, 94, 118, 86, 52, 24],
  yesterday: [10, 6, 5, 16, 42, 74, 62, 88, 106, 79, 48, 22],
  '3d': [48, 96, 113],
  '7d': [3, 100, 5, 60, 6, 7, 113],
  '30d': [
    28, 34, 42, 31, 56, 74, 63, 45, 39, 52, 68, 91, 84, 72, 66, 58, 49, 63, 79,
    96, 112, 88, 75, 64, 83, 104, 118, 92, 108, 126,
  ],
  '90d': [320, 410, 385, 520, 610, 560, 690, 745, 680, 815, 790, 920, 980],
  '180d': [1420, 1860, 2340, 2180, 3050, 3680],
  '365d': [
    1260, 1480, 1920, 1740, 2150, 2680, 2420, 2890, 3360, 3120, 3840, 4260,
  ],
}

function buildRangeSeries(range: VisitRange): VisitPoint[] {
  const values = RANGE_VALUES[range]
  const today = dayjs()

  if (range === 'today' || range === 'yesterday') {
    return values.map((value, index) => ({
      label: `${String(index * 2).padStart(2, '0')}:00`,
      value,
    }))
  }

  if (range === '180d' || range === '365d') {
    return values.map((value, index) => ({
      label: today
        .subtract(values.length - 1 - index, 'month')
        .format('YYYY-MM'),
      value,
    }))
  }

  if (range === '90d') {
    return values.map((value, index) => ({
      label: today
        .subtract((values.length - 1 - index) * 7, 'day')
        .format('MM-DD'),
      value,
    }))
  }

  return values.map((value, index) => ({
    label: today.subtract(values.length - 1 - index, 'day').format('MM-DD'),
    value,
  }))
}

const { baseChartOption, EChartsTheme, getEChartsColor } = useEChartsTheme()

const dataSource = computed(() => buildRangeSeries(selectedRange.value))

const chartOption = computed<EChartsCoreOption>(() => ({
  ...baseChartOption.value,
  grid: { bottom: 38, left: 48, right: 18, top: 16 },
  tooltip: {
    ...baseChartOption.value.tooltip,
    trigger: 'axis',
  },
  xAxis: {
    axisLabel: { color: getEChartsColor('secondaryText') },
    axisLine: { lineStyle: { color: getEChartsColor('axisLine') } },
    axisTick: { show: false },
    boundaryGap: false,
    data: dataSource.value.map((item) => item.label),
    type: 'category',
  },
  yAxis: {
    axisLabel: { color: getEChartsColor('secondaryText') },
    axisLine: { show: false },
    splitLine: {
      lineStyle: {
        color: getCssRgbVarAlpha(
          '--w-border-regular',
          0.64,
          'rgba(148, 163, 184, 0.18)'
        ),
      },
    },
    type: 'value',
  },
  series: [
    {
      areaStyle: {
        color: getCssRgbVarAlpha(
          '--w-color-primary',
          0.16,
          'rgba(22, 119, 255, 0.16)'
        ),
      },
      data: dataSource.value.map((item) => item.value),
      itemStyle: { color: getCssRgbVar('--w-color-primary', '#1677ff') },
      lineStyle: {
        color: getCssRgbVar('--w-color-primary', '#1677ff'),
        width: 2,
      },
      name: '访问',
      showSymbol: false,
      smooth: true,
      type: 'line',
    },
  ],
}))
</script>
