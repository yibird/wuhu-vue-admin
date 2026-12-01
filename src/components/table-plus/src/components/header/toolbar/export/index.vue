<template>
  <button
    type="button"
    class="table-plus-toolbar-button"
    aria-label="导出数据"
    @click="open = true"
  >
    <Icon name="i-lucide:download" :size="18" />
  </button>
  <ExportData v-model:open="open" />
</template>

<script lang="ts" setup>
import { Icon } from '@/components/icon'
import ExportData from './export-data.vue'

const open = ref(false)
</script>
