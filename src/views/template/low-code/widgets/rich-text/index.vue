<template>
  <div class="w-full rounded-8 bg-container p-12 grid gap-8">
    <div v-if="title" class="text-15px text-main font-600">{{ title }}</div>
    <template v-for="(line, idx) in paragraphs" :key="idx">
      <div
        v-if="line.startsWith('- ') || line.startsWith('• ')"
        class="flex items-start gap-6 text-13px text-regular"
      >
        <span class="mt-7 size-5 shrink-0 rounded-full bg-primary" />
        <span>{{ line.slice(2) }}</span>
      </div>
      <p v-else class="m-0 text-13px text-regular leading-relaxed">
        {{ line }}
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    title?: string
    content?: string
  }>(),
  {
    title: '',
    content: '',
  }
)

const paragraphs = computed(() =>
  String(props.content ?? '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
)
</script>
