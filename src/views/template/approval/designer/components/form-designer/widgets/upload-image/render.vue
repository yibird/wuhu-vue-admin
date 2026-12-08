<template>
  <div
    v-if="isDesign"
    class="pointer-events-none flex flex-col items-center justify-center gap-6 rounded-7 b-dashed-1-main/70 bg-fill/45 px-16 py-20 text-center text-secondary"
  >
    <Icon name="i-lucide:image-plus" :size="18" class="text-primary" />
    <span class="text-regular">点击或拖拽上传图片</span>
    <span
      v-if="node.componentProps.tip"
      class="max-w-full truncate text-12px text-muted"
    >
      {{ node.componentProps.tip }}
    </span>
  </div>

  <div v-else class="flex flex-col gap-6">
    <a-button :size="size" :disabled="disabled" @click="addMockImage">
      + 模拟上传图片
    </a-button>
    <div v-if="files.length > 0" class="flex flex-wrap gap-6">
      <span
        v-for="(fileName, idx) in files"
        :key="`${fileName}-${idx}`"
        class="inline-flex items-center gap-5 rounded-5 b-1-secondary bg-fill px-8 py-3 text-12px text-regular"
      >
        <span>{{ fileName }}</span>
        <button
          v-if="!disabled"
          type="button"
          class="cursor-pointer border-0 bg-transparent p-0 text-muted hover:text-error"
          @click="removeFile(idx)"
        >
          ×
        </button>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'
import type { WidgetRenderProps } from '../types'

const props = defineProps<WidgetRenderProps>()
const emits = defineEmits<{
  'update:value': [value: unknown]
}>()

const isDesign = computed(() => props.mode === 'design')
const files = computed(() =>
  Array.isArray(props.value) ? (props.value as string[]) : []
)

function addMockImage() {
  emits('update:value', [
    ...files.value,
    `凭证图片_${files.value.length + 1}.png`,
  ])
}

function removeFile(idx: number) {
  emits(
    'update:value',
    files.value.filter((_, i) => i !== idx)
  )
}
</script>
