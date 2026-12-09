<template>
  <span
    class="inline-flex items-center gap-6"
    :style="color ? { color } : undefined"
    @click="emits('click')"
  >
    <Icon :name="icon || 'i-lucide:box'" :size="size" />
    <span v-if="label" class="text-13px">{{ label }}</span>
  </span>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    icon?: string
    size?: number
    color?: string
    label?: string
  }>(),
  {
    icon: 'i-lucide:sparkles',
    size: 20,
    color: '',
    label: '',
  }
)

const emits = defineEmits<{
  click: []
}>()
</script>
