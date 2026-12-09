<template>
  <a-divider v-bind="$attrs">
    <template v-if="text !== ''">{{ text }}</template>
  </a-divider>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    text?: string | number
  }>(),
  {
    text: '',
  }
)
</script>
