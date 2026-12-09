<template>
  <a-avatar v-bind="$attrs">
    <template v-if="!$attrs.src">{{ text }}</template>
  </a-avatar>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    text?: string
  }>(),
  {
    text: '',
  }
)
</script>
