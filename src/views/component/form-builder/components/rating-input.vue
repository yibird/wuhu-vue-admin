<template>
  <a-rate :value="value" @change="handleChange" />
</template>

<script lang="ts" setup>
const { value = 0 } = defineProps<{
  value?: number
}>()

const emit = defineEmits<{
  'update:value': [value: number]
}>()

const handleChange = (nextValue: number) => {
  emit('update:value', nextValue)
}
</script>
