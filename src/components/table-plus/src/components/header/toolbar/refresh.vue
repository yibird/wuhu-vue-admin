<template>
  <button
    type="button"
    class="table-plus-toolbar-button"
    :disabled="loading"
    aria-label="刷新表格"
    @click="refresh"
  >
    <Icon
      :name="loading ? 'i-lucide:loader-circle' : 'i-lucide:refresh-cw'"
      :size="18"
      :class="{ 'animate-spin': loading }"
    />
  </button>
</template>

<script lang="ts" setup>
import { Icon } from '@/components/icon'
import { useContext } from '@/components/table-plus/src/context'

const { loading, refresh } = useContext()
</script>
