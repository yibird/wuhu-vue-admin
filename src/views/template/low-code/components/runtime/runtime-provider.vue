<template>
  <slot />
</template>

<script setup lang="ts">
import { provide } from 'vue'

import { RUNTIME_KEY } from '../../core'
import type { RuntimeApi } from '../../core'

const props = defineProps<{
  runtime: RuntimeApi
}>()

provide(RUNTIME_KEY, props.runtime)
</script>
