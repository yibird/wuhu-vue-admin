<template>
  <a-steps
    v-bind="$attrs"
    :current="current"
    :direction="direction"
    :size="size"
    :items="items"
    @change="emits('change', $event)"
  />
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    current?: number
    direction?: 'horizontal' | 'vertical'
    size?: 'default' | 'small'
    items?: { title: string; description?: string }[]
  }>(),
  {
    current: 1,
    direction: 'horizontal',
    size: 'small',
    items: () => [],
  }
)

const emits = defineEmits<{
  change: [step: number]
}>()
</script>
