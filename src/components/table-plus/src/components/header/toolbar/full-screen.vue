<template>
  <button
    type="button"
    class="table-plus-toolbar-button"
    :aria-label="fullscreen ? '退出全屏' : '全屏显示'"
    @click="fullscreen = !fullscreen"
  >
    <Icon
      :name="fullscreen ? 'i-lucide:minimize' : 'i-lucide:maximize'"
      :size="18"
    />
  </button>
</template>

<script lang="ts" setup>
import { Icon } from '@/components/icon'

const fullscreen = ref(false)
</script>
