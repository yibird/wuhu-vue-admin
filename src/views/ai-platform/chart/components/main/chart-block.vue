<template>
  <div class="w-full min-w-0 flex flex-col gap-8">
    <div
      v-if="showToolbar"
      class="flex flex-wrap items-center justify-between gap-8"
    >
      <div v-if="title" class="text-13px text-main font-600">
        {{ title }}
      </div>
      <a-segmented
        v-if="canSwitch"
        v-model:value="activeType"
        :options="segmentedOptions"
        class="ml-auto"
      >
        <template #labelRender="{ value }">
          <span class="inline-flex items-center gap-5 text-13px">
            <Icon :name="getSwitchOption(value).icon" :size="14" />
            <span>{{ getSwitchOption(value).label }}</span>
          </span>
        </template>
      </a-segmented>
    </div>

    <div class="w-full min-w-0" :style="{ height: `${height}px` }">
      <Chart
        :option="chartOption"
        :theme="EChartsTheme"
        autoresize
        class="full min-h-0"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { Chart, useEChartsTheme } from '@/components/chart'
import { useChartAdapter } from '../../json-render/chart-adapter'
import type { AiChartType } from '../../json-render/catalog'

const props = withDefaults(
  defineProps<{
    type: AiChartType
    rows: Array<{ label: string; value: number }>
    title?: string
    /**
     * @desc 图表高度像素值
     * @default 260
     */
    height?: number
    /**
     * @desc 是否展示交互式图表类型切换器
     * @default true
     */
    switchable?: boolean
  }>(),
  { height: 260, switchable: true }
)

const SWITCHABLE_TYPES: ReadonlySet<AiChartType> = new Set([
  'area',
  'line',
  'bar',
  'pie',
])

const switchOptions: Array<{
  value: AiChartType
  label: string
  icon: string
}> = [
  { value: 'area', label: '面积', icon: 'i-lucide:area-chart' },
  { value: 'bar', label: '柱状', icon: 'i-lucide:bar-chart-3' },
  { value: 'line', label: '折线', icon: 'i-lucide:line-chart' },
  { value: 'pie', label: '占比', icon: 'i-lucide:pie-chart' },
]

const segmentedOptions = switchOptions.map((item) => ({
  value: item.value,
  label: item.label,
}))

function getSwitchOption(value: string | number) {
  return switchOptions.find((item) => item.value === value) ?? switchOptions[0]
}

const activeType = shallowRef<AiChartType>(props.type)

watch(
  () => props.type,
  (next) => {
    activeType.value = next
  }
)

const canSwitch = computed(
  () => props.switchable && SWITCHABLE_TYPES.has(props.type)
)
const showToolbar = computed(() => Boolean(props.title || canSwitch.value))

const { EChartsTheme } = useEChartsTheme()
const toChartOption = useChartAdapter()

const chartOption = computed(() =>
  toChartOption({
    type: activeType.value,
    rows: props.rows,
    title: canSwitch.value ? undefined : props.title,
  })
)
</script>
