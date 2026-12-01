<template>
  <div class="min-w-0 flex-1">
    <slot name="headerLeft">
      <h2 v-if="title" class="m-0 truncate text-md text-main font-700">
        {{ title }}
      </h2>
      <p v-if="description" class="m-0 mt-3 text-xs text-secondary">
        {{ description }}
      </p>
    </slot>
  </div>
</template>

<script lang="ts" setup>
import { useContext } from '../../context'

const { title, description } = useContext()
</script>
