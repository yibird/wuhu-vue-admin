<template>
  <a-layout class="h-full">
    <LayoutSider />
    <a-layout content-class="h-full">
      <div class="relative h-full">
        <Scrollbar
          ref="scrollbarRef"
          class="h-full"
          :classes="{ view: 'min-h-full flex flex-col' }"
        >
          <div :class="fixedHeader ? 'sticky top-0 z-100' : ''">
            <LayoutHeader />
            <LayoutTabs v-if="showTabs" />
          </div>
          <LayoutContent :style="contentStyle" @page-enter="resetScroll" />
          <LayoutFooter />
        </Scrollbar>
        <Transition name="fade">
          <div
            v-if="showRouteLoading"
            class="absolute inset-x-0 bottom-0 z-20 flex"
            :style="routeLoadingStyle"
          >
            <Loading
              :animation="loadingAnimation"
              :size="64"
              gradient
              description="页面加载中..."
              class="size-full"
            />
          </div>
        </Transition>
      </div>
    </a-layout>
  </a-layout>
  <FloatingBar />
  <Preferences
    v-if="preferencesOpen"
    v-model:open="preferencesOpen"
    @close="closePreferences"
  />
  <SearchModal v-if="searchOpen" v-model:open="searchOpen" />
  <LockScreenModal v-if="lockOpen" v-model:open="lockOpen" />
</template>

<script lang="ts" setup>
import LayoutSider from './sider/index.vue'
import LayoutHeader from './header/index.vue'
import LayoutTabs from './tabs/index.vue'
import LayoutContent from './content/index.vue'
import LayoutFooter from './footer/index.vue'
import { Preferences, FloatingBar } from './preferences'
import { SearchModal, LockScreenModal } from './config'
import { Loading } from '@wuhu-vue-ui/loading'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'
import { pendingRouteViewPath } from '@/router/utils/route'
import { useAppStore } from '@/store'
import { useIframe } from './content/hooks'
import { useLayout, useModal } from './hooks'

const { fixedHeader, showTabs, contentStyle, routeLoadingStyle, resetScroll } =
  useLayout()
const { preferencesOpen, searchOpen, lockOpen, closePreferences } = useModal()
const { isIframe } = useIframe()
const { animation } = useAppStore()

const loadingAnimation = computed(() => animation.value.loadingAnimation)
const showRouteLoading = computed(
  () =>
    !isIframe.value &&
    animation.value.enablePageLoading &&
    pendingRouteViewPath.value !== null
)
</script>
