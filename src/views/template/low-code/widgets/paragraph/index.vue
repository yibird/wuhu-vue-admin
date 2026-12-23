<template>
  <a-typography-paragraph v-bind="$attrs" :ellipsis="resolvedEllipsis">
    {{ text }}
  </a-typography-paragraph>
</template>

<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    text?: string | number
    ellipsis?: boolean
    ellipsisRows?: number
  }>(),
  {
    text: '',
    ellipsis: false,
    ellipsisRows: undefined,
  }
)

const resolvedEllipsis = computed(() => {
  if (!props.ellipsis) return false
  return props.ellipsisRows ? { rows: props.ellipsisRows } : true
})
</script>
