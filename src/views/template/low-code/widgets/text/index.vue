<template>
  <a-typography-text v-bind="$attrs" :type="resolvedType as never">
    {{ text }}
  </a-typography-text>
</template>

<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    text?: string | number
    type?: string
  }>(),
  {
    text: '',
    type: undefined,
  }
)

const resolvedType = computed(() =>
  props.type && props.type !== 'default' && props.type !== 'regular'
    ? props.type
    : undefined
)
</script>
