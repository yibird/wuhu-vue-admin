<template>
  <a-layout-content
    class="relative grid w-full min-h-full flex-1 overflow-hidden"
  >
    <div class="w-page-transition relative h-full overflow-x-hidden">
      <ErrorBoundary :fallback="ContentError" stop-propagation>
        <IframeView v-if="isIframe" :src="iframeSrc" />
        <RouterView v-else v-slot="{ Component, route }">
          <Transition
            :name="pageAnimation"
            :mode="pageAnimationMode"
            @before-enter="emits('pageEnter')"
          >
            <KeepAlive :include="include" :exclude="exclude" :max="max">
              <component
                v-if="!refreshing"
                :is="Component"
                :key="route.fullPath"
              />
            </KeepAlive>
          </Transition>
        </RouterView>
      </ErrorBoundary>
      <Transition name="fade">
        <div v-if="showRouteLoading" class="absolute inset-0 z-20 flex">
          <Loading :type="loadingAnimation" description="页面加载中..." />
        </div>
      </Transition>
    </div>
  </a-layout-content>
</template>

<script lang="ts" setup>
import { ErrorBoundary } from '@/components/error-boundary'
import { Loading } from '@/components/loading'
import { pendingRouteViewPath } from '@/router/utils/route'
import { useAppStore } from '@/store'
import { useIframe, useKeepAlive, useTransition } from './hooks'
import { ContentError, IframeView } from './components'

const emits = defineEmits<{
  /**
   * 新页面入场前触发
   *
   * @desc 供外层复位内容区滚动位置
   */
  pageEnter: []
}>()

const { include, exclude, max, refreshing } = useKeepAlive()
const { pageAnimation, pageAnimationMode } = useTransition()
const { isIframe, iframeSrc } = useIframe()
const { animation } = useAppStore()

const loadingAnimation = computed(() => animation.value.loadingAnimation)
const showRouteLoading = computed(
  () =>
    !isIframe.value &&
    animation.value.enablePageLoading &&
    pendingRouteViewPath.value !== null
)
</script>
