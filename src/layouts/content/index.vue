<template>
  <a-layout-content
    class="relative grid w-full min-h-full flex-1 overflow-hidden"
  >
    <div class="w-page-transition relative h-full overflow-x-hidden">
      <ErrorBoundary class="content-error-boundary">
        <template #fallback="{ error, info, instance, reset }">
          <ContentError
            :error="error"
            :info="info"
            :instance="instance"
            @reset="reset"
          />
        </template>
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
      <div v-if="!isOnline" class="absolute inset-0 z-10 bg-page">
        <ContentError :error="null" offline />
      </div>
    </div>
  </a-layout-content>
</template>

<script lang="ts" setup>
import { useOnline } from '@vueuse/core'
import { ErrorBoundary } from '@wuhu-vue-ui/error-boundary'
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

const isOnline = useOnline()
const { include, exclude, max, refreshing } = useKeepAlive()
const { pageAnimation, pageAnimationMode } = useTransition()
const { isIframe, iframeSrc } = useIframe()
</script>
<style scoped>
.content-error-boundary,
.content-error-boundary :deep(.w-error-boundary__content),
.content-error-boundary :deep(.w-error-boundary__fallback-container) {
  height: 100%;
  min-height: 100%;
}
</style>
