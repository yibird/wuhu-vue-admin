<template>
  <a-upload v-bind="$attrs">
    <a-button type="default">
      <Icon name="i-lucide:upload" :size="14" class="mr-6" />
      选择文件
    </a-button>
  </a-upload>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'

defineOptions({ inheritAttrs: false })
</script>
