import type { Message } from '../../../types'
import type { MaybeRefOrGetter } from 'vue'

/**
 * 虚拟列表渲染项：加载历史、日期分隔、未读分隔、消息行、输入中提示
 */
export type MessageListItem =
  | { type: 'load-more'; id: 'load-more-history' }
  | { type: 'divider'; id: string; label: string }
  | { type: 'unread-divider'; id: 'unread-divider' }
  | {
      type: 'message'
      message: Message
      isGroupStart: boolean
      isGroupEnd: boolean
    }
  | { type: 'typing'; id: 'typing-indicator' }

interface UseMessageListOptions {
  /**
   * @desc 会话消息
   */
  messages: MaybeRefOrGetter<Message[]>
  /**
   * @desc 进入会话时的未读数量
   */
  unreadCount: MaybeRefOrGetter<number>
  /**
   * @desc 对方是否正在输入
   */
  typing: MaybeRefOrGetter<boolean>
  /**
   * @desc 是否紧凑消息流
   */
  compact: MaybeRefOrGetter<boolean>
  /**
   * @desc 是否还有更早的历史消息可加载
   */
  hasMoreHistory: MaybeRefOrGetter<boolean>
  /**
   * @desc 当前是否处于筛选模式（筛选模式下隐藏顶部历史分页）
   */
  filtered: MaybeRefOrGetter<boolean>
  /**
   * @desc 获取虚拟列表的滚动元素
   */
  getScrollElement: () => HTMLElement | null
  /**
   * @desc 滚动到指定下标
   */
  scrollToIndex: (
    index: number,
    align?: 'auto' | 'start' | 'center' | 'end'
  ) => void
  /**
   * @desc 自动滚动到底部时通知父级
   */
  onScrollToBottom?: () => void
  /**
   * @desc 未读定位完成
   */
  onUnreadClear?: () => void
}

/** 距离底部小于该值视为「在底部」 */
const BOTTOM_THRESHOLD = 100
/** 离开底部超过该距离才显示「回到底部」按钮 */
const SCROLL_BUTTON_THRESHOLD = 360
/** 平滑滚动期间忽略自动滚动冲突的时长 */
const AUTO_SCROLL_LOCK = 120

/**
 * 消息列表的视图模型与滚动行为
 *
 * 负责：日期/未读分隔插入、连续发送者分组、加载历史保持视口位置、
 * 离开底部新消息计数、定位指定消息并高亮闪烁。
 */
export function useMessageList(options: UseMessageListOptions) {
  const showScrollButton = shallowRef(false)
  const isAtBottom = shallowRef(true)
  const isAutoScrolling = shallowRef(false)
  const unreadDismissed = shallowRef(false)
  const firstUnreadId = shallowRef('')
  const newIncomingCount = shallowRef(0)
  const highlightedMessageId = shallowRef('')

  let scrollResetTimer: number | undefined
  let highlightTimer: number | undefined

  const initialUnreadCount = toValue(options.unreadCount)
  const initialMessages = toValue(options.messages)
  if (initialUnreadCount > 0 && initialMessages.length > 0) {
    const index = Math.max(0, initialMessages.length - initialUnreadCount)
    firstUnreadId.value = initialMessages[index]?.id ?? ''
  }

  const renderedItems = computed<MessageListItem[]>(() => {
    const list = toValue(options.messages)
    const items: MessageListItem[] = []

    if (
      toValue(options.hasMoreHistory) &&
      !toValue(options.filtered) &&
      list.length > 0
    ) {
      items.push({ type: 'load-more', id: 'load-more-history' })
    }

    let prevDateGroup = ''
    for (let index = 0; index < list.length; index += 1) {
      const message = list[index]
      const dateGroup = message.dateGroup || '今天'

      if (dateGroup !== prevDateGroup) {
        items.push({
          type: 'divider',
          id: `divider-${dateGroup}-${message.id}`,
          label: `${dateGroup} ${message.timestamp}`.trim(),
        })
        prevDateGroup = dateGroup
      }

      if (
        firstUnreadId.value &&
        message.id === firstUnreadId.value &&
        !unreadDismissed.value &&
        !toValue(options.filtered)
      ) {
        items.push({ type: 'unread-divider', id: 'unread-divider' })
      }

      const isStandalone = Boolean(
        message.recalled || message.type === 'system'
      )
      const prev = index > 0 ? list[index - 1] : undefined
      const next = index < list.length - 1 ? list[index + 1] : undefined

      const prevStandalone = Boolean(prev?.recalled || prev?.type === 'system')
      const nextStandalone = Boolean(next?.recalled || next?.type === 'system')

      const prevSameRun = Boolean(
        !isStandalone &&
        prev &&
        !prevStandalone &&
        prev.senderId === message.senderId &&
        (prev.dateGroup || '今天') === dateGroup &&
        message.id !== firstUnreadId.value
      )

      const nextSameRun = Boolean(
        !isStandalone &&
        next &&
        !nextStandalone &&
        next.senderId === message.senderId &&
        (next.dateGroup || '今天') === dateGroup &&
        next.id !== firstUnreadId.value
      )

      items.push({
        type: 'message',
        message,
        isGroupStart: !prevSameRun,
        isGroupEnd: !nextSameRun,
      })
    }

    if (toValue(options.typing)) {
      items.push({ type: 'typing', id: 'typing-indicator' })
    }

    return items
  })

  const showUnread = computed(
    () =>
      toValue(options.unreadCount) > 0 &&
      Boolean(firstUnreadId.value) &&
      !unreadDismissed.value &&
      !toValue(options.filtered)
  )

  function estimateRowSize(item: MessageListItem) {
    switch (item.type) {
      case 'load-more':
        return 42
      case 'divider':
      case 'unread-divider':
        return 36
      case 'typing':
        return 56
      case 'message': {
        if (item.message.recalled || item.message.type === 'system') return 38
        if (item.message.type === 'image') return 220
        if (item.message.type === 'forward') return 148
        const base = toValue(options.compact) ? 62 : 78
        return item.isGroupStart ? base + 12 : base
      }
    }
  }

  function getRowKey(item: MessageListItem) {
    return item.type === 'message' ? item.message.id : item.id
  }

  function handleScroll() {
    const target = options.getScrollElement()
    if (!target) return
    const distanceToBottom =
      target.scrollHeight - target.scrollTop - target.clientHeight
    isAtBottom.value = distanceToBottom < BOTTOM_THRESHOLD
    if (isAtBottom.value) {
      newIncomingCount.value = 0
    }
    showScrollButton.value =
      !isAtBottom.value &&
      (distanceToBottom > SCROLL_BUTTON_THRESHOLD || newIncomingCount.value > 0)
  }

  function scrollToBottom(behavior: ScrollBehavior = 'smooth') {
    const container = options.getScrollElement()
    if (!container || isAutoScrolling.value) return

    isAutoScrolling.value = true
    newIncomingCount.value = 0
    showScrollButton.value = false
    container.scrollTo({
      top: container.scrollHeight,
      behavior,
    })
    options.onScrollToBottom?.()
    window.clearTimeout(scrollResetTimer)
    scrollResetTimer = window.setTimeout(() => {
      isAutoScrolling.value = false
    }, AUTO_SCROLL_LOCK)
  }

  function scrollToFirstUnread() {
    const index = renderedItems.value.findIndex(
      (item) =>
        item.type === 'message' && item.message.id === firstUnreadId.value
    )
    if (index < 0) return

    unreadDismissed.value = true
    options.scrollToIndex(index, 'center')
    triggerHighlight(firstUnreadId.value)
    options.onUnreadClear?.()
  }

  function triggerHighlight(messageId: string) {
    highlightedMessageId.value = ''
    nextTick(() => {
      highlightedMessageId.value = messageId
      window.clearTimeout(highlightTimer)
      highlightTimer = window.setTimeout(() => {
        highlightedMessageId.value = ''
        highlightTimer = undefined
      }, 1800)
    })
  }

  function scrollToMessage(messageId: string): boolean {
    const index = renderedItems.value.findIndex(
      (item) => item.type === 'message' && item.message.id === messageId
    )
    if (index < 0) return false

    options.scrollToIndex(index, 'center')
    triggerHighlight(messageId)
    return true
  }

  onMounted(() => {
    nextTick(() => scrollToBottom('auto'))
  })

  onBeforeUnmount(() => {
    window.clearTimeout(scrollResetTimer)
    window.clearTimeout(highlightTimer)
  })

  watch(
    () => {
      const list = toValue(options.messages)
      return [
        list.length,
        list[0]?.id ?? '',
        list.at(-1)?.id ?? '',
        list.at(-1)?.senderId ?? '',
      ] as const
    },
    (
      [nextLen, nextFirstId, nextLastId, nextLastSender],
      [prevLen, prevFirstId, prevLastId]
    ) => {
      // 1. 头部追加历史消息：保持当前阅读滚动偏移
      if (nextLen > prevLen && nextFirstId !== prevFirstId && prevLen > 0) {
        const container = options.getScrollElement()
        if (!container) return
        const prevHeight = container.scrollHeight
        const prevTop = container.scrollTop
        nextTick(() => {
          const delta = container.scrollHeight - prevHeight
          if (delta > 0) {
            container.scrollTop = prevTop + delta
          }
        })
        return
      }

      // 2. 尾部追加新消息：在底部或本人发送时自动滚动，否则累积新消息提示
      if (nextLen > prevLen && nextLastId !== prevLastId) {
        if (isAtBottom.value || nextLastSender === 'me') {
          nextTick(() => {
            if (!isAutoScrolling.value) scrollToBottom('smooth')
          })
        } else {
          newIncomingCount.value += nextLen - prevLen
          showScrollButton.value = true
        }
      }
    },
    { flush: 'pre' }
  )

  watch(
    () => toValue(options.typing),
    (isTyping) => {
      if (isTyping && isAtBottom.value) {
        nextTick(() => scrollToBottom('smooth'))
      }
    }
  )

  return {
    renderedItems,
    showUnread,
    showScrollButton,
    newIncomingCount,
    highlightedMessageId,
    estimateRowSize,
    getRowKey,
    handleScroll,
    scrollToBottom,
    scrollToFirstUnread,
    scrollToMessage,
  }
}
