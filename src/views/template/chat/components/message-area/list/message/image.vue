<template>
  <div class="max-w-240">
    <button
      type="button"
      class="group/img relative block max-w-full overflow-hidden rounded-8 border-0 bg-secondary/40 p-0 cursor-pointer focus-visible:(outline-2 outline-primary outline-offset-2)"
      aria-label="预览图片"
      @click.stop="$emit('preview', content)"
    >
      <div
        v-if="loading && !failed"
        class="h-140 w-180 flex-center bg-secondary/60 text-placeholder"
      >
        <Icon name="i-lucide:image" :size="24" class="opacity-50" />
      </div>
      <div
        v-if="failed"
        class="h-110 w-180 flex-col flex-center gap-6 bg-secondary text-xs text-secondary"
      >
        <Icon name="i-lucide:image-off" :size="20" />
        <span>图片加载失败</span>
      </div>
      <img
        v-else
        :src="content"
        alt="聊天图片"
        class="block max-h-240 max-w-240 rounded-8 object-cover transition-transform duration-200 group-hover/img:scale-102"
        :class="loading ? 'hidden' : ''"
        loading="lazy"
        @load="loading = false"
        @error="handleError"
      />
      <span
        v-if="!loading && !failed"
        class="pointer-events-none absolute bottom-6 right-6 size-26 flex-center rounded-full bg-black/45 text-white opacity-0 transition-opacity duration-200 group-hover/img:opacity-100"
      >
        <Icon name="i-lucide:zoom-in" :size="14" />
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'

interface Props {
  /**
   * @desc 图片地址
   */
  content: string
}

const props = defineProps<Props>()

defineEmits<{
  /**
   * @desc 点击预览图片
   */
  preview: [url: string]
}>()

const loading = shallowRef(true)
const failed = shallowRef(false)

watch(
  () => props.content,
  () => {
    loading.value = true
    failed.value = false
  }
)

function handleError() {
  loading.value = false
  failed.value = true
}
</script>
