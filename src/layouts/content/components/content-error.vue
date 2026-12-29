<template>
  <Exception
    v-if="networkDisconnected"
    class="full overflow-auto"
    type="networkError"
    title="网络连接已断开"
    description="请检查网络连接，恢复后页面将自动重试。"
  />
  <Exception
    v-else
    class="full overflow-auto"
    type="serverError"
    title="抱歉，页面组件发生了客户端错误"
    :description="defaultMessage"
  >
    <details
      v-if="showDetails"
      class="w-full rounded-8 border border-regular bg-secondary p-16 text-left"
    >
      <summary class="cursor-pointer text-sm text-main font-500">
        查看错误详情
      </summary>
      <div class="mt-12 grid gap-8">
        <div
          v-for="item in detailRows"
          :key="item.label"
          class="flex gap-12 text-sm leading-6"
        >
          <span class="w-72 shrink-0 text-muted">{{ item.label }}</span>
          <span class="min-w-0 flex-1 break-all text-main">
            {{ item.value }}
          </span>
        </div>
        <pre
          v-if="stack"
          class="m-0 max-h-220 overflow-auto whitespace-pre-wrap break-words rounded-6 bg-container p-12 text-xs leading-5 text-secondary"
          >{{ stack }}</pre>
      </div>
    </details>
    <a-button type="primary" @click="handleReset">刷新页面</a-button>
  </Exception>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { Exception } from '@wuhu-vue-ui/exception'
import { isNetworkDisconnectedError } from '@/errors'
import { isNullish } from '@/utils/is'
import { useTabs } from '@/hooks'
import type { ComponentPublicInstance } from 'vue'

const props = withDefaults(
  defineProps<{
    error: unknown
    info?: string
    instance?: ComponentPublicInstance | null
    showDetails?: boolean
    offline?: boolean
  }>(),
  {
    info: '未知阶段',
    instance: null,
    showDetails: import.meta.env.DEV,
    offline: false,
  }
)

const emits = defineEmits<{
  reset: []
}>()

const { refreshCurrentTab } = useTabs()
const defaultMessage = '页面渲染时捕获到异常，请稍后重试或联系管理员。'

const networkDisconnected = computed(
  () => props.offline || isNetworkDisconnectedError(props.error)
)

const normalizedError = computed(() => {
  if (isNullish(props.error)) return null
  return props.error instanceof Error
    ? props.error
    : new Error(String(props.error))
})

const stack = computed(() => normalizedError.value?.stack)
const timestamp = computed(() =>
  normalizedError.value ? dayjs().format('YYYY-MM-DD HH:mm:ss') : '-'
)
const detailRows = computed(() => [
  {
    label: '错误信息',
    value: normalizedError.value?.message || defaultMessage,
  },
  {
    label: '组件',
    value: props.instance?.$options?.name || '未知组件',
  },
  { label: '阶段', value: props.info },
  { label: '时间', value: timestamp.value },
])

function handleReset() {
  // 先复位错误边界,再刷新当前页,避免刷新后仍停留在错误回退页
  emits('reset')
  refreshCurrentTab()
}
</script>
