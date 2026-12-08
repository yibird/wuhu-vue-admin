<template>
  <nav
    class="chatgpt-minimap pointer-events-none absolute bottom-0 right-14 top-0 z-14 flex items-center max-[900px]:hidden"
    aria-label="对话迷你地图"
  >
    <div
      class="minimap-rail pointer-events-auto max-h-420 flex flex-col items-end overflow-x-hidden overflow-y-auto py-4 pl-6 pr-2"
      @mouseleave="hoverIndex = -1"
    >
      <a-tooltip
        v-for="(item, index) in messages"
        :key="item.id"
        placement="left"
        :mouse-enter-delay="0.05"
        :mouse-leave-delay="0"
      >
        <template #title>
          <span class="minimap-tooltip-text">{{ item.preview }}</span>
        </template>

        <button
          type="button"
          class="minimap-bar-btn flex items-center justify-end border-0 bg-transparent p-0 cursor-pointer focus-visible:outline-none"
          :class="{
            'is-active': activeId === item.id,
            'is-hovered': hoverIndex === index,
            'is-near': hoverIndex >= 0 && Math.abs(hoverIndex - index) === 1,
          }"
          :aria-label="`跳转到提问：${item.preview}`"
          @mouseenter="hoverIndex = index"
          @focus="hoverIndex = index"
          @blur="hoverIndex = -1"
          @click="jump(item)"
        >
          <span class="minimap-dash block rounded-full" />
        </button>
      </a-tooltip>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { useMessageMiniMap } from './hooks'
import type {
  MessageMiniMapEmits,
  MessageMiniMapItem,
  MessageMiniMapProps,
} from './types'

const props = defineProps<MessageMiniMapProps>()
const emits = defineEmits<MessageMiniMapEmits>()

const hoverIndex = shallowRef(-1)

const { activeId } = useMessageMiniMap({
  messages: () => props.messages,
  container: () => props.container,
})

function jump(item: MessageMiniMapItem) {
  activeId.value = item.id
  const container = props.container
  if (container && item.el) {
    const containerRect = container.getBoundingClientRect()
    const itemRect = item.el.getBoundingClientRect()
    const targetTop =
      container.scrollTop + (itemRect.top - containerRect.top) - 24
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    })
  } else {
    item.el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  emits('select', item)
}
</script>

<style scoped>
.minimap-rail {
  scrollbar-width: none;
}

.minimap-rail::-webkit-scrollbar {
  display: none;
}

.minimap-bar-btn {
  width: 28px;
  height: 12px;
}

.minimap-dash {
  width: 14px;
  height: 2.5px;
  background-color: rgb(var(--w-color-primary) / 28%);
  transition:
    width 140ms var(--w-motion-ease-enter),
    background-color 140ms var(--w-motion-ease);
}

.minimap-bar-btn.is-near .minimap-dash {
  width: 18px;
  background-color: rgb(var(--w-color-primary) / 55%);
}

.minimap-bar-btn.is-active .minimap-dash {
  width: 22px;
  height: 3px;
  background-color: rgb(var(--w-color-primary) / 85%);
}

.minimap-bar-btn.is-hovered .minimap-dash {
  width: 26px;
  height: 3px;
  background-color: rgb(var(--w-color-primary));
}

.minimap-tooltip-text {
  display: -webkit-box;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
}

@media (prefers-reduced-motion: reduce) {
  .minimap-dash {
    transition: none;
  }
}
</style>
