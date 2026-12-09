<template>
  <a-modal
    v-model:open="open"
    :footer="null"
    :width="760"
    :destroy-on-hidden="true"
    centered
  >
    <template #title>
      <div class="flex items-center gap-10">
        <span class="text-base text-main font-600">图片预览</span>
        <span
          v-if="gallery.length > 1"
          class="rounded-full bg-secondary px-8 py-2 text-xs text-secondary tabular-nums"
        >
          {{ currentIndex + 1 }} / {{ gallery.length }}
        </span>
      </div>
    </template>

    <div class="flex flex-col gap-12 pt-4">
      <div
        class="relative flex h-[56vh] min-h-320 items-center justify-center overflow-hidden rounded-10 bg-secondary/75"
      >
        <button
          v-if="gallery.length > 1"
          type="button"
          class="button absolute left-12 top-1/2 z-2 size-36 -translate-y-1/2 rounded-full bg-container/90 text-main shadow-md transition-colors hover:(bg-container text-primary)"
          title="上一张 (←)"
          aria-label="查看上一张图片"
          @click="step(-1)"
        >
          <Icon name="i-lucide:chevron-left" :size="18" />
        </button>

        <img
          v-if="currentUrl"
          :src="currentUrl"
          alt="聊天图片预览"
          class="max-h-full max-w-full select-none object-contain transition-transform duration-200"
          :style="imageStyle"
        />

        <button
          v-if="gallery.length > 1"
          type="button"
          class="button absolute right-12 top-1/2 z-2 size-36 -translate-y-1/2 rounded-full bg-container/90 text-main shadow-md transition-colors hover:(bg-container text-primary)"
          title="下一张 (→)"
          aria-label="查看下一张图片"
          @click="step(1)"
        >
          <Icon name="i-lucide:chevron-right" :size="18" />
        </button>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-10">
        <div class="flex items-center gap-6">
          <a-button size="small" @click="zoomOut">
            <template #icon>
              <Icon name="i-lucide:zoom-out" :size="14" />
            </template>
          </a-button>
          <span
            class="min-w-48 text-center text-xs text-secondary tabular-nums"
          >
            {{ Math.round(scale * 100) }}%
          </span>
          <a-button size="small" @click="zoomIn">
            <template #icon>
              <Icon name="i-lucide:zoom-in" :size="14" />
            </template>
          </a-button>
          <a-button size="small" @click="rotateRight">
            <template #icon>
              <Icon name="i-lucide:rotate-cw" :size="14" />
            </template>
            旋转
          </a-button>
          <a-button size="small" @click="resetTransform">重置</a-button>
        </div>

        <a-button type="primary" size="small" @click="downloadCurrent">
          <template #icon>
            <Icon name="i-lucide:download" :size="14" />
          </template>
          下载原图
        </a-button>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { Icon } from '@/components/icon'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 当前会话的图片地址集合
     */
    images?: string[]
    /**
     * @desc 初始预览的图片地址
     */
    initialUrl?: string
  }>(),
  {
    images: () => [],
    initialUrl: '',
  }
)

const open = defineModel<boolean>('open', { default: false })

const currentIndex = shallowRef(0)
const scale = shallowRef(1)
const rotation = shallowRef(0)

const gallery = computed(() => {
  if (!props.initialUrl) return props.images
  if (props.images.includes(props.initialUrl)) return props.images
  return [props.initialUrl, ...props.images]
})

const currentUrl = computed(
  () => gallery.value[currentIndex.value] ?? props.initialUrl
)

const imageStyle = computed(() => ({
  transform: `scale(${scale.value}) rotate(${rotation.value}deg)`,
}))

watch(
  [open, () => props.initialUrl],
  ([isOpen, url]) => {
    if (!isOpen) return
    const index = gallery.value.indexOf(url)
    currentIndex.value = index >= 0 ? index : 0
    resetTransform()
  },
  { immediate: true }
)

function step(delta: number) {
  if (gallery.value.length <= 1) return
  currentIndex.value =
    (currentIndex.value + delta + gallery.value.length) % gallery.value.length
  resetTransform()
}

function zoomIn() {
  scale.value = Math.min(3, Number((scale.value + 0.25).toFixed(2)))
}

function zoomOut() {
  scale.value = Math.max(0.5, Number((scale.value - 0.25).toFixed(2)))
}

function rotateRight() {
  rotation.value = (rotation.value + 90) % 360
}

function resetTransform() {
  scale.value = 1
  rotation.value = 0
}

function downloadCurrent() {
  if (!currentUrl.value) return
  const link = document.createElement('a')
  link.href = currentUrl.value
  link.download = `chat-image-${currentIndex.value + 1}.png`
  link.target = '_blank'
  link.click()
}

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (!open.value) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    step(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    step(1)
  }
})
</script>
