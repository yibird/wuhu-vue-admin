<template>
  <a-breadcrumb v-bind="$attrs" :items="breadcrumbItems" />
</template>

<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ inheritAttrs: false })

export interface BreadcrumbWidgetItem {
  title: string
  path?: string
}

const props = withDefaults(
  defineProps<{
    items?: BreadcrumbWidgetItem[]
  }>(),
  {
    items: () => [],
  }
)

const emits = defineEmits<{
  itemClick: [payload: { item: BreadcrumbWidgetItem; index: number }]
}>()

const breadcrumbItems = computed(() =>
  (props.items ?? []).map((item, idx) => ({
    title: item.title,
    onClick: () => emits('itemClick', { item, index: idx }),
  }))
)
</script>
