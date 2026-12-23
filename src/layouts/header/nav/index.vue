<template>
  <div
    v-if="show"
    class="relative h-50 pr-10 flex items-center justify-between overflow-hidden"
  >
    <Collapsed />
    <Breadcrumb />
  </div>
  <div v-else class="flex min-w-0 flex-1 items-center overflow-hidden">
    <Collapsed v-if="isMixMode" class="sm:hidden" />
    <Menu />
  </div>
</template>
<script lang="ts" setup>
import { appStore } from '@/store'
import { MENU_MODE } from '@/constants'
import Collapsed from './collapsed.vue'
import Breadcrumb from './breadcrumb.vue'
import Menu from './menu.vue'

const store = appStore()

const show = computed(
  () =>
    store.app.menuMode === MENU_MODE.Vertical ||
    store.app.menuMode === MENU_MODE.Split
)
const isMixMode = computed(() => store.app.menuMode === MENU_MODE.Mix)
</script>
