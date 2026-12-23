<template>
  <a-checkbox v-bind="$attrs">
    <template v-if="label">{{ label }}</template>
  </a-checkbox>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    label?: string
  }>(),
  {
    label: '',
  }
)
</script>
