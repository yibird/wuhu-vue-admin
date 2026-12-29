<template>
  <Card class="page-enter page-enter--7" title="渠道转化效果">
    <template #extra>
      <a-radio-group v-model:value="mode">
        <a-radio-button value="conversion">访问与转化</a-radio-button>
        <a-radio-button value="efficiency">客单与 ROI</a-radio-button>
      </a-radio-group>
    </template>
    <a-skeleton :loading="props.loading" active :paragraph="{ rows: 6 }">
      <div class="h-276 w-full p-12 max-md:h-240">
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
import { Card } from '@/components'
import {
  BasicChart,
  getCssRgbVar,
  getCssRgbVarAlpha,
  useEChartsTheme,
} from '@/components/chart'
import type { EChartsCoreOption } from 'echarts/core'

type ViewMode = 'conversion' | 'efficiency'

interface ChannelMetric {
  /**
   * 渠道名称，与流量来源保持一致
   */
  name: string
  /**
   * 访问次数（合计 12,486，与流量来源一致）
   */
  visits: number
  /**
   * 成交订单数
   */
  orders: number
  /**
   * 转化率（百分比数值）
   */
  conversionRate: number
  /**
   * 客单价（元）
   */
  avgOrder: number
  /**
   * 投入产出比
   */
  roi: number
}

const props = withDefaults(defineProps<{ loading?: boolean }>(), {
  loading: false,
})

const mode = shallowRef<ViewMode>('conversion')
const { baseChartOption, EChartsTheme, getEChartsColor } = useEChartsTheme()

const channels: ChannelMetric[] = [
  {
    name: '自然搜索',
    visits: 5244,
    orders: 236,
    conversionRate: 4.5,
    avgOrder: 318,
    roi: 6.8,
  },
  {
    name: '直接访问',
    visits: 3496,
    orders: 182,
    conversionRate: 5.2,
    avgOrder: 386,
    roi: 8.4,
  },
  {
    name: '社交媒体',
    visits: 2248,
    orders: 74,
    conversionRate: 3.3,
    avgOrder: 245,
    roi: 3.6,
  },
  {
    name: '广告投放',
    visits: 1498,
    orders: 61,
    conversionRate: 4.1,
    avgOrder: 352,
    roi: 2.9,
  },
]

const channelByName = new Map(channels.map((item) => [item.name, item]))

const chartOption = computed<EChartsCoreOption>(() => {
  const isConversion = mode.value === 'conversion'
  const secondaryText = getEChartsColor('secondaryText')
  const axisLineColor = getEChartsColor('axisLine')
  const splitLineColor = getCssRgbVarAlpha(
    '--w-border-regular',
    0.64,
    'rgba(148, 163, 184, 0.18)'
  )
  const barColor = isConversion
    ? getCssRgbVarAlpha('--w-color-primary', 0.85, 'rgba(22, 119, 255, 0.85)')
    : getCssRgbVarAlpha('--w-color-info', 0.82, 'rgba(64, 150, 255, 0.82)')
  const lineColor = isConversion
    ? getCssRgbVar('--w-color-success', '#52c41a')
    : getCssRgbVar('--w-color-warning', '#faad14')

  return {
    ...baseChartOption.value,
    grid: { bottom: 32, left: 52, right: 48, top: 42 },
    legend: {
      top: 0,
      left: 'center',
      itemHeight: 8,
      itemWidth: 14,
      textStyle: { color: secondaryText, fontSize: 12 },
    },
    tooltip: {
      ...baseChartOption.value.tooltip,
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: unknown) => {
        const list = Array.isArray(params) ? params : []
        const first = list[0] as { name?: string } | undefined
        const name = first?.name ?? ''
        const channel = channelByName.get(name)
        if (!channel) return ''
        if (isConversion) {
          return `${name}<br/>访问量：${channel.visits.toLocaleString()}<br/>成交单：${channel.orders} 单<br/>转化率：${channel.conversionRate}%`
        }
        return `${name}<br/>客单价：¥${channel.avgOrder}<br/>ROI：${channel.roi}<br/>成交单：${channel.orders} 单`
      },
    },
    xAxis: {
      axisLabel: { color: secondaryText },
      axisLine: { lineStyle: { color: axisLineColor } },
      axisTick: { show: false },
      data: channels.map((item) => item.name),
      type: 'category',
    },
    yAxis: [
      {
        axisLabel: {
          color: secondaryText,
          formatter: isConversion ? '{value}' : '¥{value}',
        },
        axisLine: { show: false },
        name: isConversion ? '访问量' : '客单价',
        nameTextStyle: { color: secondaryText, fontSize: 11 },
        splitLine: { lineStyle: { color: splitLineColor } },
        type: 'value',
      },
      {
        axisLabel: {
          color: secondaryText,
          formatter: isConversion ? '{value}%' : '{value}',
        },
        axisLine: { show: false },
        name: isConversion ? '转化率' : 'ROI',
        nameTextStyle: { color: secondaryText, fontSize: 11 },
        splitLine: { show: false },
        type: 'value',
      },
    ],
    series: [
      {
        barMaxWidth: 34,
        data: channels.map((item) =>
          isConversion ? item.visits : item.avgOrder
        ),
        itemStyle: { borderRadius: [6, 6, 0, 0], color: barColor },
        name: isConversion ? '访问量' : '客单价',
        type: 'bar',
      },
      {
        data: channels.map((item) =>
          isConversion ? item.conversionRate : item.roi
        ),
        itemStyle: { color: lineColor },
        lineStyle: { color: lineColor, width: 2.5 },
        name: isConversion ? '转化率' : 'ROI',
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        type: 'line',
        yAxisIndex: 1,
      },
    ],
  }
})
</script>
