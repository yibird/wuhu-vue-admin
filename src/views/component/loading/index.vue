<template>
  <View :full="true" class="bg-page">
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
            <h1 class="m-0 text-xl text-main font-600">Loading</h1>
            <p class="mb-0 mt-6 text-sm leading-22 text-secondary">
              支持多种动画和容器、全局两种加载模式。
            </p>
          </div>
          <a-tag color="blue">@wuhu-vue-ui/loading</a-tag>
        </header>

        <div class="grid gap-14">
          <div class="flex flex-wrap items-center justify-between gap-10">
            <a-segmented
              v-model:value="loadingType"
              :options="loadingOptions"
            />
            <div class="flex items-center gap-12">
              <label class="flex items-center gap-7 text-sm text-secondary">
                <span>显示描述</span>
                <a-switch v-model:checked="showDescription" size="small" />
              </label>
              <a-button @click="previewFullScreen">
                <template #icon>
                  <Icon name="i-lucide:maximize-2" :size="15" />
                </template>
                预览全屏加载
              </a-button>
            </div>
          </div>
          <div class="h-300 overflow-hidden rounded-6 b-1-muted">
            <Loading
              :animation="loadingType"
              :size="56"
              gradient
              :description="showDescription ? '正在加载业务数据...' : undefined"
              class="size-full"
            />
          </div>
        </div>
      </section>
    </div>
    <Loading
      :open="fullScreenVisible"
      :animation="loadingType"
      :size="64"
      gradient
      description="Wuhu-admin"
      full
      :z-index="9999"
    />
  </View>
</template>

<script setup lang="ts">
import { Loading } from '@wuhu-vue-ui/loading'
import { Icon } from '@/components'
import { LOADING_ADNIMATION } from '@/constants'
import type { LoadingAnimation as LoadingAnimationValue } from '@/constants'

const loadingType = shallowRef<LoadingAnimationValue>(LOADING_ADNIMATION.Beat)
const showDescription = shallowRef(true)
const fullScreenVisible = shallowRef(false)
let fullScreenTimer: ReturnType<typeof setTimeout> | undefined

const loadingOptions = [
  { label: '跳动', value: LOADING_ADNIMATION.Beat },
  { label: '旋转点阵', value: LOADING_ADNIMATION.Spinner },
  { label: '脉冲扩散', value: LOADING_ADNIMATION.Pulse },
  { label: '柱状跳动', value: LOADING_ADNIMATION.Bars },
  { label: '圆环旋转', value: LOADING_ADNIMATION.Ring },
] satisfies Array<{ label: string; value: LoadingAnimationValue }>

function previewFullScreen() {
  if (fullScreenTimer) clearTimeout(fullScreenTimer)
  fullScreenVisible.value = true
  fullScreenTimer = setTimeout(() => {
    fullScreenVisible.value = false
    fullScreenTimer = undefined
  }, 1800)
}

onBeforeUnmount(() => {
  if (fullScreenTimer) clearTimeout(fullScreenTimer)
})
</script>
