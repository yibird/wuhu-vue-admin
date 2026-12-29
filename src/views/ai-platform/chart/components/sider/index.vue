<template>
  <aside
    ref="siderRef"
    class="agent-sider relative h-full min-h-0 shrink-0 flex flex-col overflow-hidden border-0 b-r-1-muted transition-[width,min-width,max-height] duration-200 ease-[var(--w-motion-ease-enter)] will-change-[width] max-xl:(h-auto w-full min-w-0 border-r-0 b-b-1-muted)"
    :class="
      collapsed
        ? 'w-60 min-w-60 max-xl:max-h-56'
        : 'w-284 min-w-284 max-2xl:(w-268 min-w-268) max-xl:max-h-250 max-md:max-h-220'
    "
    :style="asideStyle"
  >
    <Header v-model:collapsed="collapsed" @create="emits('create')" />

    <div
      class="overflow-hidden px-12 transition-[max-height,opacity,padding] duration-150 ease-[var(--w-motion-ease-enter)]"
      :class="
        collapsed
          ? 'max-h-0 pb-0 opacity-0 pointer-events-none'
          : 'max-h-96 pb-8 opacity-100'
      "
      :aria-hidden="collapsed"
      :inert="collapsed"
    >
      <a-input
        v-model:value="keyword"
        allow-clear
        placeholder="搜索对话"
        aria-label="搜索对话"
      >
        <template #prefix>
          <Icon name="i-lucide:search" :size="14" class="text-muted" />
        </template>
      </a-input>

      <div class="mt-8">
        <a-segmented v-model:value="activeView" :options="viewOptions" block>
          <template #labelRender="{ value }">
            <span
              class="inline-flex items-center justify-center gap-4 text-12px"
            >
              <span class="truncate">{{ getViewOption(value).label }}</span>
              <span
                v-if="getViewOption(value).count > 0"
                class="text-11px tabular-nums"
                :class="
                  activeView === value ? 'text-primary font-600' : 'text-muted'
                "
              >
                {{ getViewOption(value).count }}
              </span>
            </span>
          </template>
        </a-segmented>
      </div>
    </div>

    <List
      :items="filteredItems"
      :active-id="activeId"
      :collapsed="collapsed"
      :empty-text="emptyText"
      :empty-hint="emptyHint"
      @change="handleListChange"
      @archive="emits('archive', $event)"
      @delete="emits('delete', $event)"
      @pin="emits('pin', $event)"
      @rename="(id, title) => emits('rename', id, title)"
    />

    <div
      v-if="!collapsed"
      class="group absolute bottom-0 right-0 top-0 z-10 w-6 flex justify-end cursor-col-resize touch-none select-none max-xl:hidden"
      role="separator"
      aria-orientation="vertical"
      aria-label="拖拽调整侧边栏宽度，双击恢复默认"
      title="拖拽调整宽度，双击恢复默认"
      @pointerdown="handleResizeStart"
      @dblclick="handleResizeReset"
    >
      <span
        class="h-full w-2 bg-transparent transition-colors duration-100 group-hover:bg-primary/60"
        :class="isResizing ? 'bg-primary' : ''"
      />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import Header from './header.vue'
import List from './list.vue'
import type { SiderEmits, SiderProps } from '../types'

const props = withDefaults(defineProps<SiderProps>(), {
  items: () => [],
  activeId: '',
})

const emits = defineEmits<SiderEmits>()
const collapsed = shallowRef(false)
const keyword = shallowRef('')
type SiderView = 'all' | 'pinned' | 'archived'

const SIDER_MIN_WIDTH = 228
const SIDER_MAX_WIDTH = 420

const siderRef = useTemplateRef<HTMLElement>('siderRef')
const siderWidth = shallowRef(0)
const isResizing = shallowRef(false)
const stopResize = shallowRef<() => void>()
const isWideScreen = useMediaQuery('(min-width: 1280px)')

const asideStyle = computed(() => {
  const style: Record<string, string> = {}

  if (isWideScreen.value && !collapsed.value && siderWidth.value > 0) {
    style.width = `${siderWidth.value}px`
    style.minWidth = `${siderWidth.value}px`
  }

  if (isResizing.value) style.transition = 'none'

  return style
})

function clampWidth(width: number) {
  return Math.min(SIDER_MAX_WIDTH, Math.max(SIDER_MIN_WIDTH, Math.round(width)))
}

function handleResizeStart(event: PointerEvent) {
  const aside = siderRef.value
  const handle = event.currentTarget
  if (!aside || !(handle instanceof HTMLElement) || collapsed.value) return

  const startX = event.clientX
  const startWidth = aside.getBoundingClientRect().width
  isResizing.value = true
  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'

  const handleMove = (moveEvent: PointerEvent) => {
    siderWidth.value = clampWidth(startWidth + moveEvent.clientX - startX)
  }

  const handleEnd = () => {
    isResizing.value = false
    stopResize.value = undefined
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    handle.removeEventListener('pointermove', handleMove)
    handle.removeEventListener('pointerup', handleEnd)
    handle.removeEventListener('pointercancel', handleEnd)
  }

  stopResize.value = handleEnd
  handle.setPointerCapture(event.pointerId)
  handle.addEventListener('pointermove', handleMove)
  handle.addEventListener('pointerup', handleEnd)
  handle.addEventListener('pointercancel', handleEnd)
}

function handleResizeReset() {
  siderWidth.value = 0
}

function handleListChange(id: string) {
  if (collapsed.value) collapsed.value = false
  emits('change', id)
}

onBeforeUnmount(() => stopResize.value?.())

const activeView = shallowRef<SiderView>('all')

const viewCounts = computed(() =>
  props.items.reduce(
    (counts, item) => {
      if (item.archived) {
        counts.archived += 1
        return counts
      }

      counts.all += 1
      if (item.pinned) counts.pinned += 1
      return counts
    },
    { all: 0, pinned: 0, archived: 0 } satisfies Record<SiderView, number>
  )
)

const viewOptions = computed<
  Array<{ value: SiderView; label: string; count: number }>
>(() => [
  {
    value: 'all',
    label: '全部',
    count: viewCounts.value.all,
  },
  {
    value: 'pinned',
    label: '置顶',
    count: viewCounts.value.pinned,
  },
  {
    value: 'archived',
    label: '归档',
    count: viewCounts.value.archived,
  },
])

function getViewOption(value: string | number) {
  return (
    viewOptions.value.find((item) => item.value === value) ??
    viewOptions.value[0]
  )
}

const emptyText = computed(() => {
  if (keyword.value.trim()) return '没有匹配的对话'
  if (activeView.value === 'pinned') return '暂无置顶对话'
  if (activeView.value === 'archived') return '暂无归档对话'
  return '暂无对话记录'
})

const emptyHint = computed(() => {
  if (keyword.value.trim()) return '换个关键词试试'
  return activeView.value === 'archived'
    ? '归档的对话会收纳在这里'
    : '点击「新对话」开启新的 Agent 任务'
})

const filteredItems = computed(() => {
  const value = keyword.value.trim().toLowerCase()

  return props.items
    .filter((item) => {
      if (activeView.value === 'pinned') return item.pinned && !item.archived
      if (activeView.value === 'archived') return item.archived
      return !item.archived
    })
    .filter((item) => {
      if (!value) return true

      return [item.title, item.description, item.tag]
        .filter(Boolean)
        .some((text) => text!.toLowerCase().includes(value))
    })
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
})
</script>

<style scoped>
.agent-sider {
  background-color: rgb(var(--w-bg-container));
}
</style>
