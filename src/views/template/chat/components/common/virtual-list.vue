<template>
  <ResizeContainer class="min-h-0 h-full w-full" @resize="handleViewportResize">
    <Scrollbar
      ref="scrollbarRef"
      class="min-h-0 h-full w-full"
      :classes="{ view: 'min-h-full p-10' }"
      @scroll="emits('scroll')"
    >
      <div
        v-if="items.length"
        class="relative w-full"
        role="list"
        :aria-label="ariaLabel"
        :style="surfaceStyle"
      >
        <div
          v-for="virtualItem in virtualItems"
          :key="getVirtualItemKey(virtualItem)"
          :ref="measureElement"
          :data-index="virtualItem.index"
          class="absolute left-0 top-0 w-full will-change-transform"
          role="listitem"
          :style="getItemStyle(virtualItem)"
        >
          <slot :item="getItem(virtualItem.index)" :index="virtualItem.index" />
        </div>
      </div>
      <div v-else class="h-full min-h-full">
        <slot name="empty" />
      </div>
    </Scrollbar>
  </ResizeContainer>
</template>

<script setup lang="ts" generic="T">
import { useVirtualizer } from '@tanstack/vue-virtual'
import { isFunc } from '@/utils/is'
import {
  ResizeContainer,
  type ResizeContainerResizeEvent,
} from '@wuhu-vue-ui/resize-container'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'
import type { ComponentPublicInstance, CSSProperties } from 'vue'
import type { VirtualItem } from '@tanstack/vue-virtual'

const props = withDefaults(
  defineProps<{
    items: readonly T[]
    estimateSize?: number | ((item: T, index: number) => number)
    overscan?: number
    ariaLabel?: string
    getItemKey?: (item: T, index: number) => string | number
    /**
     * @desc 内容不足一屏时的对齐方式
     * @default 'start'
     */
    align?: 'start' | 'center'
  }>(),
  {
    estimateSize: 64,
    overscan: 6,
    ariaLabel: undefined,
    getItemKey: undefined,
    align: 'start',
  }
)

const emits = defineEmits<{
  scroll: []
}>()

defineSlots<{
  default(props: { item: T; index: number }): unknown
  empty(): unknown
}>()

/**
 * 滚动容器交给 @wuhu-vue-ui/scrollbar,
 * 虚拟列表仍然以它的 wrapRef 作为滚动元素
 */
const scrollbarRef =
  useTemplateRef<InstanceType<typeof Scrollbar>>('scrollbarRef')
const getScrollElement = () => scrollbarRef.value?.wrapRef ?? null

const virtualizerOptions = computed(() => ({
  count: props.items.length,
  getScrollElement,
  estimateSize: (index: number) =>
    isFunc(props.estimateSize)
      ? props.estimateSize(props.items[index] as T, index)
      : props.estimateSize,
  getItemKey: (index: number) =>
    props.getItemKey?.(props.items[index] as T, index) ?? index,
  overscan: props.overscan,
  useAnimationFrameWithResizeObserver: true,
}))

const virtualizer = useVirtualizer<HTMLElement, HTMLElement>(virtualizerOptions)
const virtualItems = computed(() => virtualizer.value.getVirtualItems())
const totalSize = computed(() => virtualizer.value.getTotalSize())

const viewportHeight = shallowRef(0)

function handleViewportResize(size: ResizeContainerResizeEvent) {
  viewportHeight.value = size.height
}

/**
 * 内容实际高度
 *
 * 条目全部渲染时取最后一条的 end 最准确;未全部渲染说明内容已超出视口,
 * 此时沿用虚拟列表总高度即可(偏移会归零,不影响滚动)。
 */
const contentHeight = computed(() => {
  const rendered = virtualItems.value
  const last = rendered.at(-1)
  if (last && rendered.length === props.items.length) return last.end
  return totalSize.value
})

/**
 * 内容不足一屏时垂直居中
 *
 * 直接测量视口高度,用 margin-top 把不足一屏的内容推到中间;
 * 内容超出时偏移为 0,不影响正常滚动。
 */
const surfaceStyle = computed<CSSProperties>(() => {
  const offset =
    props.align === 'center'
      ? Math.max(0, (viewportHeight.value - contentHeight.value) / 2)
      : 0

  return {
    height: `${totalSize.value}px`,
    marginTop: `${offset}px`,
  }
})
function getItemStyle(item: VirtualItem): CSSProperties {
  return {
    transform: `translate3d(0, ${item.start}px, 0)`,
  }
}

function getItem(index: number) {
  return props.items[index] as T
}

function getVirtualItemKey(item: VirtualItem) {
  return typeof item.key === 'bigint' ? item.key.toString() : item.key
}

function measureElement(element: Element | ComponentPublicInstance | null) {
  const target =
    element instanceof HTMLElement
      ? element
      : element instanceof Element
        ? null
        : element?.$el
  if (target instanceof HTMLElement) virtualizer.value.measureElement(target)
}

defineExpose<{
  getScrollElement: () => HTMLElement | null
  scrollToIndex: (
    index: number,
    align?: 'auto' | 'start' | 'center' | 'end'
  ) => void
}>({
  getScrollElement,
  scrollToIndex: (index: number, align = 'start') =>
    virtualizer.value.scrollToIndex(index, { align }),
})
</script>
