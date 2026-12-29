<template>
  <a-layout-header
    v-if="header.show"
    class="w-layout-header transition-[background-color,border-color,color] duration-300 ease-[var(--w-motion-ease-enter)]"
  >
    <HeaderNav />
    <HeaderToolbar />
  </a-layout-header>
</template>
<script lang="ts" setup>
import { useAppStore } from '@/store'
import HeaderNav from './nav/index.vue'
import HeaderToolbar from './toolbar/index.vue'

const { header } = useAppStore()
</script>

<style scoped>
.ant-layout-header.w-layout-header {
  position: relative;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 50px;
  padding: 0 10px;
  background-color: var(--w-header-bg);
  border-bottom: 1px solid rgb(var(--w-header-border-color));
  backdrop-filter: var(--w-header-filter);
}
</style>
