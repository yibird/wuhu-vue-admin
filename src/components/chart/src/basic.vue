<template>
  <ChartInstance
    ref="instanceRef"
    v-bind="$attrs"
    :option="option"
    :loading="loading"
    :loading-options="resolvedLoadingOptions"
    :autoresize="autoresize"
    :manual-update="manualUpdate"
    class="w-full"
    :style="{ height: chartHeight }"
  />
</template>

<script lang="ts" setup>
import ChartInstance from './instance.vue'
import { useBasicECharts } from './hooks/useBasicECharts'
import { useChartTheme } from './hooks/useChartTheme'
import type { LoadingOptions } from 'vue-echarts'
import type { ChartExpose, ChartProps } from './types'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<ChartProps>(), {
  loading: false,
  autoresize: true,
  manualUpdate: false,
  height: '100%',
})

useBasicECharts()

const { theme } = useChartTheme()

const chartHeight = computed(() =>
  typeof props.height === 'number' ? `${props.height}px` : props.height
)

const resolvedLoadingOptions = computed<LoadingOptions>(() => ({
  ...theme.value.loading,
  ...props.loadingOptions,
}))

const instanceRef = useTemplateRef<ChartExpose>('instanceRef')

const setOption: ChartExpose['setOption'] = (option, opts) => {
  instanceRef.value?.setOption(option, opts)
}

const expose: ChartExpose = {
  get chart() {
    return instanceRef.value?.chart
  },
  setOption,
  resize: () => {
    instanceRef.value?.resize()
  },
}

defineExpose(expose)
</script>
