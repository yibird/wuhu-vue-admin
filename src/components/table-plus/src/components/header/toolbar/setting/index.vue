<template>
  <a-popover trigger="click" placement="bottomRight">
    <template #content>
      <Panel />
    </template>
    <button
      type="button"
      class="table-plus-toolbar-button"
      aria-label="表格设置"
    >
      <Icon name="i-lucide:settings-2" :size="18" />
    </button>
  </a-popover>
</template>

<script lang="ts" setup>
import { Icon } from '@/components/icon'
import Panel from './panel.vue'
</script>
