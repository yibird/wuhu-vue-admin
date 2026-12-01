<template>
  <View :full="true" :padding="false" class="bg-page">
    <div
      class="h-full min-h-full w-full p-16 md:p-20 overflow-x-hidden overflow-y-auto"
    >
      <section
        class="mx-auto max-w-1280 rounded-8 b-1-muted bg-container p-16 shadow-xs md:p-20"
      >
        <header
          class="mb-16 flex flex-wrap items-start justify-between gap-12 b-b-1-muted pb-14"
        >
          <div class="min-w-0">
            <h1 class="m-0 text-xl text-main font-600">Chart</h1>
            <p class="mb-0 mt-6 text-sm leading-22 text-secondary">
              基于 echarts/core 按需注册，颜色自动跟随明暗模式与动态主题色。
            </p>
          </div>
          <a-tag color="blue">src/components/chart</a-tag>
        </header>

        <div class="mb-16 flex flex-wrap items-center gap-12">
          <a-button type="primary" ghost @click="refreshData">
            刷新数据
          </a-button>
          <label class="flex items-center gap-8 text-sm text-secondary">
            <a-switch v-model:checked="loading" />
            加载态
          </label>
          <span class="text-xs text-muted">
            切换外观模式或主题色后，图表会自动更新
          </span>
        </div>

        <div class="grid gap-16 xl:grid-cols-2">
          <article class="rounded-8 b-1-muted bg-secondary p-14 xl:col-span-2">
            <header class="mb-10">
              <h2 class="m-0 text-sm text-main font-600">折线图</h2>
              <p class="m-0 mt-3 text-xs text-muted">近 7 日访问与转化趋势</p>
            </header>
            <div class="h-300 w-full">
              <TrendLineChart
                :labels="labels"
                :series="lineSeries"
                :loading="loading"
              />
            </div>
          </article>

          <article class="rounded-8 b-1-muted bg-secondary p-14">
            <header class="mb-10">
              <h2 class="m-0 text-sm text-main font-600">柱状图</h2>
              <p class="m-0 mt-3 text-xs text-muted">区域订单对比</p>
            </header>
            <div class="h-300 w-full">
              <RegionBarChart
                :labels="regionLabels"
                :series="barSeries"
                :loading="loading"
              />
            </div>
          </article>

          <article class="rounded-8 b-1-muted bg-secondary p-14">
            <header class="mb-10">
              <h2 class="m-0 text-sm text-main font-600">饼图</h2>
              <p class="m-0 mt-3 text-xs text-muted">流量来源占比</p>
            </header>
            <div class="h-300 w-full">
              <TrafficPieChart :data="pieData" :loading="loading" />
            </div>
          </article>
        </div>
      </section>
    </div>
  </View>
</template>

<script lang="ts" setup>
import { formatDateLabel } from '@/components/chart'
import TrendLineChart from './components/trend-line-chart.vue'
import RegionBarChart from './components/region-bar-chart.vue'
import TrafficPieChart from './components/traffic-pie-chart.vue'

const DAY = 24 * 60 * 60 * 1000

const labels = Array.from({ length: 7 }, (_, index) =>
  formatDateLabel(Date.now() - (6 - index) * DAY)
)
const regionLabels = ['华东', '华北', '华南', '西部', '海外']

const loading = shallowRef(false)

const lineSeries = shallowRef([
  { name: '访问量', data: [820, 932, 901, 934, 1290, 1330, 1320] },
  { name: '转化量', data: [320, 432, 401, 434, 690, 730, 620] },
])

const barSeries = shallowRef([
  { name: '本月', data: [1240, 980, 1160, 760, 540] },
  { name: '上月', data: [1080, 920, 1020, 640, 480] },
])

const pieData = shallowRef([
  { name: '直接访问', value: 420 },
  { name: '搜索引擎', value: 360 },
  { name: '社交媒体', value: 240 },
  { name: '外部链接', value: 160 },
  { name: '其他', value: 80 },
])

function jitter(values: number[], ratio = 0.18) {
  return values.map((value) =>
    Math.round(value * (1 + (Math.random() - 0.5) * ratio))
  )
}

function refreshData() {
  lineSeries.value = lineSeries.value.map((item) => ({
    ...item,
    data: jitter(item.data),
  }))
  barSeries.value = barSeries.value.map((item) => ({
    ...item,
    data: jitter(item.data),
  }))
  pieData.value = pieData.value.map((item) => {
    const [value] = jitter([item.value], 0.3)
    return { ...item, value: value ?? item.value }
  })
}
</script>
