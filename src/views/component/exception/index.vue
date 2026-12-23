<template>
  <View :full="true" class="bg-page">
    <div
      class="h-full min-h-full w-full overflow-x-hidden overflow-y-auto p-16 md:p-20"
    >
      <section
        class="mx-auto max-w-1280 rounded-8 b-1-muted bg-container p-16 shadow-xs md:p-20"
      >
        <header
          class="mb-16 flex flex-wrap items-start justify-between gap-12 b-b-1-muted pb-14"
        >
          <div class="min-w-0">
            <h1 class="m-0 text-xl text-main font-600">Exception</h1>
            <p class="mb-0 mt-6 text-sm leading-22 text-secondary">
              统一 400、403、404、500 与网络异常状态。
            </p>
          </div>
          <a-tag color="blue">@wuhu-vue-ui/exception</a-tag>
        </header>

        <div class="grid gap-12">
          <a-segmented
            v-model:value="exceptionType"
            :options="exceptionOptions"
          />
          <div
            class="min-h-460 flex items-center justify-center overflow-hidden rounded-6 b-1-muted bg-page"
          >
            <Exception :type="exceptionType">
              <a-button type="primary" @click="openHomeTab">返回首页</a-button>
            </Exception>
          </div>
        </div>
      </section>
    </div>
  </View>
</template>

<script setup lang="ts">
import { Exception, type ExceptionType } from '@wuhu-vue-ui/exception'
import { useTabs } from '@/hooks'

const { openHomeTab } = useTabs()
const exceptionType = shallowRef<ExceptionType>('notFound')
const exceptionOptions: { label: string; value: ExceptionType }[] = [
  { label: '404', value: 'notFound' },
  { label: '403', value: 'forbidden' },
  { label: '500', value: 'serverError' },
  { label: '400', value: 'badRequest' },
  { label: '网络异常', value: 'networkError' },
]
</script>
