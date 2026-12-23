<template>
  <a-timeline v-bind="$attrs" :items="normalizedItems as never" />
</template>

<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    items?: { children: string; color?: string }[]
  }>(),
  {
    items: () => [],
  }
)

const normalizedItems = computed(() =>
  (props.items ?? []).map((item) => ({
    content: item.children,
    color: item.color ?? 'blue',
  }))
)
</script>
