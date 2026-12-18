<template>
  <a-tooltip :title="isFullscreen ? '退出全屏 (Esc)' : '全屏显示'">
    <button
      type="button"
      data-table-plus-fullscreen-btn
      class="table-plus-toolbar-button"
      :class="{ 'text-primary': isFullscreen }"
      :aria-label="isFullscreen ? '退出全屏' : '全屏显示'"
      @click="toggleFullscreen"
    >
      <Icon
        :name="isFullscreen ? 'i-lucide:minimize' : 'i-lucide:maximize'"
        :size="18"
      />
    </button>
  </a-tooltip>
</template>

<script lang="ts" setup>
import { Icon } from '@/components/icon'
import { useContext } from '@/components/table-plus/src/context'

const { isFullscreen, toggleFullscreen } = useContext()
</script>
