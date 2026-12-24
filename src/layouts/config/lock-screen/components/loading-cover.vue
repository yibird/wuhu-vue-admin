<template>
  <!-- 锁屏 chunk 加载期间的即时遮罩:避免等待期间桌面内容仍然可见 -->
  <Loading
    full
    gradient
    :size="64"
    :animation="loadingAnimation"
    :z-index="9999"
    description="正在锁定工作区…"
  />
</template>

<script lang="ts" setup>
import { Loading } from '@wuhu-vue-ui/loading'
import { useAppStore } from '@/store'

const { animation } = useAppStore()
const loadingAnimation = computed(() => animation.value.loadingAnimation)
</script>
