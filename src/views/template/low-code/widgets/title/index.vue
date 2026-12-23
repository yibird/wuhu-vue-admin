<template>
  <a-typography-title v-bind="$attrs" :level="resolvedLevel as never">
    {{ text }}
  </a-typography-title>
</template>

<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    text?: string | number
    level?: number | string
  }>(),
  {
    text: '',
    level: 3,
  }
)

const resolvedLevel = computed(() => Number(props.level ?? 3))
</script>
