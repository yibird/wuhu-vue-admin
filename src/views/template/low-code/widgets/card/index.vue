<template>
  <a-card
    v-bind="$attrs"
    :title="title || undefined"
    :variant="bordered ? 'outlined' : 'borderless'"
    :hoverable="hoverable"
    :size="size === 'small' ? 'small' : 'medium'"
  >
    <template v-if="extra" #extra>
      <span>{{ extra }}</span>
    </template>
    <slot />
  </a-card>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    title?: string
    extra?: string
    bordered?: boolean
    hoverable?: boolean
    size?: 'medium' | 'small'
  }>(),
  {
    title: '',
    extra: '',
    bordered: true,
    hoverable: false,
    size: 'medium',
  }
)
</script>
