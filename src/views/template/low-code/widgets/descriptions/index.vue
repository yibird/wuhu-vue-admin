<template>
  <a-descriptions
    v-bind="$attrs"
    :title="title || undefined"
    :bordered="bordered"
    :column="column"
    :size="size"
  >
    <a-descriptions-item
      v-for="(item, idx) in items"
      :key="`${item.label}-${idx}`"
      :label="item.label"
      :span="item.span ?? 1"
    >
      {{ item.value }}
    </a-descriptions-item>
  </a-descriptions>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    title?: string
    bordered?: boolean
    column?: number
    size?: 'default' | 'middle' | 'small'
    items?: { label: string; value: string; span?: number }[]
  }>(),
  {
    title: '基础信息',
    bordered: true,
    column: 2,
    size: 'small',
    items: () => [],
  }
)
</script>
