<template>
  <div>
    <slot v-if="!loading" />
    <div v-else :class="loadingClass" :style="loadingStyle">
      <a-skeleton
        v-for="index in count"
        :key="index"
        :active="true"
        :avatar="variant === 'card'"
        :title="{ width: '42%' }"
        :paragraph="{ rows: rowCount, width: '100%' }"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AppSkeletonProps } from './types'

defineOptions({ name: 'AppSkeleton' })

const props = withDefaults(defineProps<AppSkeletonProps>(), {
  loading: false,
  variant: 'block',
  count: 1,
  columns: 4,
})

const rowCount = computed(() => {
  if (props.variant === 'line') return 1
  return props.variant === 'card' ? 2 : 3
})

const loadingClass = computed(() =>
  props.variant === 'card' ? 'grid gap-12' : 'flex flex-col gap-10'
)

const loadingStyle = computed(() =>
  props.variant === 'card'
    ? { gridTemplateColumns: `repeat(${props.columns}, minmax(0, 1fr))` }
    : undefined
)
</script>
