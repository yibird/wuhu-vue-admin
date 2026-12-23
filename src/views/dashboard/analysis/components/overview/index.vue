<template>
  <div class="grid grid-cols-1 gap-12 sm:grid-cols-2 xl:grid-cols-4">
    <Item
      v-for="(item, index) in items"
      :key="item.id"
      :item="item"
      :loading="loading"
      :class="`page-enter--${index + 2}`"
    />
  </div>
</template>

<script lang="ts" setup>
import Item from './item.vue'
import type { CardListProps } from './types'
const { items = [], loading = false } = defineProps<CardListProps>()
</script>
