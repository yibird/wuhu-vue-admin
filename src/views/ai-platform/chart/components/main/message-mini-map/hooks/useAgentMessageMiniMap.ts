import {
  nextTick,
  onBeforeUnmount,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue'
import type { AgentMessage } from '../../../types'
import type { MessageMiniMapItem } from '../types'

interface UseAgentMessageMiniMapOptions {
  messages: MaybeRefOrGetter<AgentMessage[]>
  container: MaybeRefOrGetter<HTMLElement | null>
}

export function useAgentMessageMiniMap(options: UseAgentMessageMiniMapOptions) {
  const container = shallowRef<HTMLElement | null>(null)
  const items = shallowRef<MessageMiniMapItem[]>([])
  let highlightedElement: HTMLElement | undefined
  let highlightTimer: number | undefined

  function syncItems() {
    const element = toValue(options.container)
    container.value = element

    if (!element) {
      items.value = []
      return
    }

    const elements = new Map<string, HTMLElement>()
    for (const child of element.querySelectorAll<HTMLElement>(
      '[data-agent-message-id]'
    )) {
      const id = child.dataset.agentMessageId
      if (id) elements.set(id, child)
    }

    // 与 ChatGPT 一致：仅收录用户提问节点，每条短横线对应一轮对话
    items.value = toValue(options.messages)
      .filter((message) => message.role === 'user')
      .map((message) => ({
        id: message.id,
        preview: message.content.replace(/\s+/g, ' ').trim() || '空提问',
        el: elements.get(message.id),
      }))
  }

  function handleSelect(item: MessageMiniMapItem) {
    highlightedElement?.classList.remove('is-minimap-target')
    window.clearTimeout(highlightTimer)

    highlightedElement = item.el
    highlightedElement?.classList.add('is-minimap-target')
    highlightTimer = window.setTimeout(() => {
      highlightedElement?.classList.remove('is-minimap-target')
      highlightedElement = undefined
    }, 800)
  }

  watch(
    () =>
      toValue(options.messages)
        .filter((message) => message.role === 'user')
        .map((message) => `${message.id}:${message.content}`),
    () => nextTick(syncItems),
    { flush: 'post', immediate: true }
  )

  onBeforeUnmount(() => {
    window.clearTimeout(highlightTimer)
    highlightedElement?.classList.remove('is-minimap-target')
  })

  return {
    container,
    handleSelect,
    items,
  }
}
