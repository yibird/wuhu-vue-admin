import { computed, shallowRef, type Ref } from 'vue'
import { Modal, message } from 'antdv-next'
import { createOlderHistoryMessages, currentUserInfo } from '../data'
import { formatCurrentTime, getMessageSummary } from '../model/message'
import { useChatSimulation } from './useChatSimulation'
import { useManagedTimeout } from './useManagedTimeout'
import type {
  ChatSendPayload,
  ChatSettings,
  Conversation,
  ForwardMessagesPayload,
  Message,
} from '../components/types'

interface UseChatMessagesOptions {
  activeConversation: Readonly<Ref<Conversation | undefined>>
  activeConversationId: Readonly<Ref<string>>
  chatSettings: Readonly<Ref<ChatSettings>>
  conversations: Ref<Conversation[]>
  messagesByConversation: Ref<Record<string, Message[]>>
  typingConversations: Ref<Set<string>>
  onIncomingMessage?: () => void
}

const MAX_HISTORY_PAGES = 2

/** 管理消息发送、编辑、撤回、转发、收藏、批量操作和历史分页。 */
export function useChatMessages(options: UseChatMessagesOptions) {
  const favoriteMessageIds = shallowRef<string[]>([])
  const historyPageByConversation = shallowRef<Record<string, number>>({})
  const loadingHistory = shallowRef(false)
  const { schedule: scheduleHistoryLoad } = useManagedTimeout()

  const activeMessages = computed(() => {
    if (!options.activeConversationId.value) return []
    return (
      options.messagesByConversation.value[
        options.activeConversationId.value
      ] ?? []
    )
  })

  const hasMoreHistory = computed(() => {
    const id = options.activeConversationId.value
    if (!id) return false
    return (historyPageByConversation.value[id] ?? 0) < MAX_HISTORY_PAGES
  })

  const {
    cancelConversation,
    cancelMessage,
    markMessageSent,
    retryMessage,
    simulateAutoReply,
  } = useChatSimulation({
    activeConversationId: options.activeConversationId,
    chatSettings: options.chatSettings,
    conversations: options.conversations,
    messagesByConversation: options.messagesByConversation,
    typingConversations: options.typingConversations,
    onIncomingMessage: options.onIncomingMessage,
  })

  function promoteConversation(conversation: Conversation) {
    if (conversation.pinned) return
    const index = options.conversations.value.findIndex(
      (item) => item.id === conversation.id
    )
    if (index < 0) return
    const [current] = options.conversations.value.splice(index, 1)
    const pinnedCount = options.conversations.value.filter(
      (item) => item.pinned
    ).length
    options.conversations.value.splice(pinnedCount, 0, current)
  }

  function refreshConversationSummary(conversationId: string) {
    const conversation = options.conversations.value.find(
      (item) => item.id === conversationId
    )
    if (!conversation) return
    const list = options.messagesByConversation.value[conversationId] ?? []
    const last = list.at(-1)
    conversation.lastMessage = last ? getMessageSummary(last) : '暂无消息'
    conversation.lastMessageTime = last?.timestamp ?? ''
  }

  function createOutgoingMessage(
    conversationId: string,
    payload: ChatSendPayload
  ): Message {
    return {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      conversationId,
      type: payload.type,
      content: payload.content,
      senderId: 'me',
      senderInfo: { ...currentUserInfo },
      timestamp: formatCurrentTime(),
      dateGroup: '今天',
      status: 'sending',
      replyTo: payload.replyTo,
      replyInfo: payload.replyInfo,
      fileInfo: payload.fileInfo,
      voiceTranscript: payload.voiceTranscript,
      forwardInfo: payload.forwardInfo,
    }
  }

  function handleMessageSend(payload: ChatSendPayload) {
    const conversation = options.activeConversation.value
    if (!conversation) return
    if (payload.editId) {
      updateMessage(payload)
      return
    }

    const conversationId = conversation.id
    const outgoing = createOutgoingMessage(conversationId, payload)

    options.messagesByConversation.value[conversationId] ??= []
    options.messagesByConversation.value[conversationId].push(outgoing)
    conversation.lastMessage = getMessageSummary(outgoing)
    conversation.lastMessageTime = outgoing.timestamp

    promoteConversation(conversation)
    markMessageSent(outgoing)
    simulateAutoReply(conversation)
  }

  function updateMessage(payload: ChatSendPayload) {
    const conversationId = options.activeConversationId.value
    if (!conversationId || !payload.editId) return

    const list = options.messagesByConversation.value[conversationId] ?? []
    const target = list.find((item) => item.id === payload.editId)
    if (!target) return

    const wasLastMessage = list.at(-1)?.id === target.id
    target.content = payload.content
    target.editedAt = formatCurrentTime()
    if (wasLastMessage) refreshConversationSummary(conversationId)
    message.success('消息已更新')
  }

  function handleMessageRetry(target: Message) {
    retryMessage(target, () => message.success('已重新发送'))
  }

  function handleMessageRecall(target: Message) {
    Modal.confirm({
      title: '撤回消息',
      content: '确定撤回这条消息吗？撤回后双方将无法查看原内容。',
      okText: '撤回',
      cancelText: '取消',
      onOk: () => {
        cancelMessage(target.id)
        const originalText = target.type === 'text' ? target.content : undefined
        target.recalled = true
        target.recalledContent = originalText
        target.content = '你撤回了一条消息'
        target.status = 'read'
        target.reactions = []
        target.replyTo = undefined
        target.replyInfo = undefined
        target.editedAt = undefined
        favoriteMessageIds.value = favoriteMessageIds.value.filter(
          (id) => id !== target.id
        )
        refreshConversationSummary(target.conversationId)
      },
    })
  }

  function handleMessageDelete(target: Message) {
    Modal.confirm({
      title: '删除消息',
      content: '删除后仅从当前聊天记录中移除。',
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: () => {
        cancelMessage(target.id)
        const list =
          options.messagesByConversation.value[target.conversationId] ?? []
        options.messagesByConversation.value[target.conversationId] =
          list.filter((item) => item.id !== target.id)
        favoriteMessageIds.value = favoriteMessageIds.value.filter(
          (id) => id !== target.id
        )
        refreshConversationSummary(target.conversationId)
      },
    })
  }

  function handleMessagesBatchDelete(targets: Message[], onDone?: () => void) {
    if (!targets.length) return
    Modal.confirm({
      title: `删除已选 ${targets.length} 条消息`,
      content: '删除后仅从当前聊天记录中移除，无法恢复。',
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: () => {
        const removeIds = new Set(targets.map((item) => item.id))
        const conversationIds = new Set(
          targets.map((item) => item.conversationId)
        )
        targets.forEach((item) => cancelMessage(item.id))

        for (const conversationId of conversationIds) {
          const list =
            options.messagesByConversation.value[conversationId] ?? []
          options.messagesByConversation.value[conversationId] = list.filter(
            (item) => !removeIds.has(item.id)
          )
          refreshConversationSummary(conversationId)
        }
        favoriteMessageIds.value = favoriteMessageIds.value.filter(
          (id) => !removeIds.has(id)
        )
        message.success(`已删除 ${targets.length} 条消息`)
        onDone?.()
      },
    })
  }

  function handleMessagesBatchFavorite(targets: Message[]) {
    const selectable = targets.filter(
      (item) => !item.recalled && item.type !== 'system'
    )
    if (!selectable.length) return
    const next = new Set(favoriteMessageIds.value)
    selectable.forEach((item) => next.add(item.id))
    favoriteMessageIds.value = [...next]
    message.success(`已收藏 ${selectable.length} 条消息`)
  }

  function handleMessagesForward(payload: ForwardMessagesPayload) {
    const { targetConversationIds, messages: selected, mode, note } = payload
    const validMessages = selected.filter(
      (item) => !item.recalled && item.type !== 'system'
    )
    if (!targetConversationIds.length || !validMessages.length) return

    const sourceTitle = options.activeConversation.value?.title ?? '会话'
    const mergedTitle =
      options.activeConversation.value?.type === 'group'
        ? `${sourceTitle}的聊天记录`
        : `${sourceTitle}与我的聊天记录`

    for (const targetId of targetConversationIds) {
      const targetConversation = options.conversations.value.find(
        (item) => item.id === targetId
      )
      if (!targetConversation) continue

      options.messagesByConversation.value[targetId] ??= []
      const list = options.messagesByConversation.value[targetId]

      if (mode === 'merged') {
        const mergedMessage = createOutgoingMessage(targetId, {
          type: 'forward',
          content: mergedTitle,
          forwardInfo: {
            title: mergedTitle,
            records: validMessages.map((item) => ({
              senderName:
                item.senderId === 'me'
                  ? '我'
                  : (item.senderInfo?.name ?? '对方'),
              content: getMessageSummary(item),
              timestamp: item.timestamp,
            })),
          },
        })
        list.push(mergedMessage)
        markMessageSent(mergedMessage)
      } else {
        for (const item of validMessages) {
          const cloned = createOutgoingMessage(targetId, {
            type: item.type,
            content: item.content,
            fileInfo: item.fileInfo ? { ...item.fileInfo } : undefined,
            voiceTranscript: item.voiceTranscript,
            forwardInfo: item.forwardInfo
              ? {
                  title: item.forwardInfo.title,
                  records: item.forwardInfo.records.map((record) => ({
                    ...record,
                  })),
                }
              : undefined,
          })
          list.push(cloned)
          markMessageSent(cloned)
        }
      }

      const trimmedNote = note?.trim()
      if (trimmedNote) {
        const noteMessage = createOutgoingMessage(targetId, {
          type: 'text',
          content: trimmedNote,
        })
        list.push(noteMessage)
        markMessageSent(noteMessage)
      }

      refreshConversationSummary(targetId)
      promoteConversation(targetConversation)
    }

    message.success(`已转发至 ${targetConversationIds.length} 个会话`)
  }

  function loadHistoryMessages() {
    const conversation = options.activeConversation.value
    if (!conversation || loadingHistory.value || !hasMoreHistory.value) return

    const conversationId = conversation.id
    const nextPage = (historyPageByConversation.value[conversationId] ?? 0) + 1
    loadingHistory.value = true

    scheduleHistoryLoad(
      () => {
        const currentConversation = options.conversations.value.find(
          (item) => item.id === conversationId
        )
        if (currentConversation) {
          const older = createOlderHistoryMessages(
            currentConversation,
            nextPage
          )
          const current =
            options.messagesByConversation.value[conversationId] ?? []
          options.messagesByConversation.value[conversationId] = [
            ...older,
            ...current,
          ]
          historyPageByConversation.value = {
            ...historyPageByConversation.value,
            [conversationId]: nextPage,
          }
        }
        loadingHistory.value = false
      },
      320,
      'load-history'
    )
  }

  async function handleMessageCopy(target: Message) {
    if (!navigator.clipboard?.writeText) {
      message.error('当前环境不支持复制')
      return
    }
    const textToCopy =
      target.type === 'text' || target.type === 'emoji'
        ? target.content
        : target.type === 'voice' && target.voiceTranscript
          ? target.voiceTranscript
          : getMessageSummary(target)

    try {
      await navigator.clipboard.writeText(textToCopy)
      message.success('已复制到剪贴板')
    } catch {
      message.error('复制失败，请检查浏览器权限')
    }
  }

  function toggleMessageFavorite(target: Message) {
    favoriteMessageIds.value = favoriteMessageIds.value.includes(target.id)
      ? favoriteMessageIds.value.filter((id) => id !== target.id)
      : [...favoriteMessageIds.value, target.id]
  }

  function handleMessageReaction(target: Message, emoji: string) {
    const reactions = target.reactions ?? []
    const reaction = reactions.find((item) => item.emoji === emoji)
    if (!reaction) {
      target.reactions = [...reactions, { emoji, count: 1, users: ['me'] }]
      return
    }
    if (reaction.users.includes('me')) {
      const users = reaction.users.filter((user) => user !== 'me')
      target.reactions =
        users.length === 0
          ? reactions.filter((item) => item.emoji !== emoji)
          : reactions.map((item) =>
              item.emoji === emoji
                ? { ...item, count: users.length, users }
                : item
            )
      return
    }
    target.reactions = reactions.map((item) =>
      item.emoji === emoji
        ? {
            ...item,
            count: item.count + 1,
            users: [...item.users, 'me'],
          }
        : item
    )
  }

  function handleMessageDownload(target: Message) {
    const fileName =
      target.fileInfo?.name ||
      target.content.split('/').at(-1) ||
      '聊天文件.txt'
    const directUrl = target.fileInfo?.url
    const isDownloadableUrl =
      Boolean(directUrl) || /^https?:\/\//.test(target.content)
    const downloadUrl =
      directUrl ||
      (isDownloadableUrl
        ? target.content
        : URL.createObjectURL(
            new Blob([`演示文件：${fileName}`], {
              type: 'text/plain;charset=utf-8',
            })
          ))
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = fileName
    link.click()
    if (!isDownloadableUrl) URL.revokeObjectURL(downloadUrl)
    message.success(`已开始下载：${fileName}`)
  }

  function handleMessagesClear(conversation: Conversation) {
    Modal.confirm({
      title: '清空消息',
      content: `确定清空「${conversation.title}」的消息记录吗？`,
      okText: '清空',
      okType: 'danger',
      cancelText: '取消',
      onOk: () => {
        cancelConversation(conversation.id)
        const messages =
          options.messagesByConversation.value[conversation.id] ?? []
        messages.forEach((item) => cancelMessage(item.id))
        const messageIds = new Set(messages.map((item) => item.id))
        options.messagesByConversation.value[conversation.id] = []
        favoriteMessageIds.value = favoriteMessageIds.value.filter(
          (id) => !messageIds.has(id)
        )
        refreshConversationSummary(conversation.id)
      },
    })
  }

  function removeConversationMessages(conversationId: string) {
    cancelConversation(conversationId)
    const messages = options.messagesByConversation.value[conversationId] ?? []
    messages.forEach((item) => cancelMessage(item.id))
    const messageIds = new Set(messages.map((item) => item.id))
    delete options.messagesByConversation.value[conversationId]
    favoriteMessageIds.value = favoriteMessageIds.value.filter(
      (id) => !messageIds.has(id)
    )
  }

  return {
    activeMessages,
    favoriteMessageIds,
    hasMoreHistory,
    loadingHistory,
    cancelConversation,
    handleMessageCopy,
    handleMessageDelete,
    handleMessageDownload,
    handleMessageReaction,
    handleMessageRecall,
    handleMessageRetry,
    handleMessageSend,
    handleMessagesBatchDelete,
    handleMessagesBatchFavorite,
    handleMessagesClear,
    handleMessagesForward,
    loadHistoryMessages,
    removeConversationMessages,
    toggleMessageFavorite,
  }
}
