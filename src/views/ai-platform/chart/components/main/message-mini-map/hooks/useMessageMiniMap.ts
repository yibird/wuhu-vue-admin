import { onBeforeUnmount, shallowRef, toValue, watch } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import type { MessageMiniMapItem } from '../types'

/**
 * 追踪当前视口正在阅读的对话轮次（以用户提问为锚点）。
 * 当用户浏览某轮较长的回复内容时，仍保持该轮提问处于激活状态。
 */
export function useMessageMiniMap(options: {
  messages: MaybeRefOrGetter<MessageMiniMapItem[]>
  container: MaybeRefOrGetter<HTMLElement | null>
}) {
  const activeId = shallowRef<MessageMiniMapItem['id']>()
  let scrollFrame = 0

  function syncActive() {
    cancelAnimationFrame(scrollFrame)
    scrollFrame = requestAnimationFrame(() => {
      const container = toValue(options.container)
      const list = toValue(options.messages)
      if (!container || list.length === 0) {
        activeId.value = undefined
        return
      }

      const nearBottom =
        container.scrollTop + container.clientHeight >=
        container.scrollHeight - 24
      if (nearBottom) {
        activeId.value = list.at(-1)?.id
        return
      }

      const viewportRect = container.getBoundingClientRect()
      const anchorY =
        viewportRect.top + Math.min(140, viewportRect.height * 0.3)

      let current = list[0]
      for (const item of list) {
        if (!item.el) continue
        const rect = item.el.getBoundingClientRect()
        if (rect.top <= anchorY) {
          current = item
        } else {
          break
        }
      }

      activeId.value = current?.id
    })
  }

  watch(
    () => toValue(options.container),
    (container, _prev, onCleanup) => {
      if (!container) return
      container.addEventListener('scroll', syncActive, { passive: true })
      syncActive()
      onCleanup(() => container.removeEventListener('scroll', syncActive))
    },
    { immediate: true }
  )

  watch(
    () => toValue(options.messages),
    () => syncActive(),
    { flush: 'post' }
  )

  onBeforeUnmount(() => cancelAnimationFrame(scrollFrame))

  return {
    activeId,
    syncActive,
  }
}
