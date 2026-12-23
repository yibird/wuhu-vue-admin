<template>
  <div class="relative h-full">
    <div v-if="loading" class="flex items-center justify-center py-20">
      <a-spin size="small" />
      <span class="ml-10 text-regular">加载中…</span>
    </div>

    <div v-else class="min-h-full h-full flex flex-col">
      <VirtualList
        ref="virtualListRef"
        class="min-h-0 flex-1"
        align="center"
        aria-label="消息列表"
        :items="renderedItems"
        :estimate-size="estimateRowSize"
        :get-item-key="getRowKey"
        @scroll="handleScroll"
      >
        <template #default="{ item }">
          <!-- 顶部加载历史消息 -->
          <div
            v-if="item.type === 'load-more'"
            class="flex items-center justify-center py-8"
          >
            <button
              type="button"
              class="button h-28 gap-6 rounded-full bg-secondary/80 px-12 text-xs text-secondary transition-colors hover:(bg-hover text-primary)"
              :disabled="loadingHistory"
              @click="emits('loadMore')"
            >
              <Icon
                :name="
                  loadingHistory ? 'i-lucide:loader-2' : 'i-lucide:history'
                "
                :size="13"
                :class="loadingHistory ? 'animate-spin' : ''"
              />
              <span>
                {{ loadingHistory ? '正在加载历史消息…' : '查看更多历史消息' }}
              </span>
            </button>
          </div>

          <!-- 日期时间分隔线 -->
          <div
            v-else-if="item.type === 'divider'"
            class="flex items-center justify-center py-10"
          >
            <span
              class="rounded-full bg-secondary/75 px-10 py-3 text-11px text-placeholder tabular-nums"
            >
              {{ item.label }}
            </span>
          </div>

          <!-- 未读消息分隔线 -->
          <div
            v-else-if="item.type === 'unread-divider'"
            class="my-6 flex items-center gap-10 px-12"
          >
            <span class="h-1 flex-1 bg-primary/25" />
            <span class="shrink-0 text-11px text-primary font-500">
              以下为新消息
            </span>
            <span class="h-1 flex-1 bg-primary/25" />
          </div>

          <!-- 消息气泡行 -->
          <MessageItem
            v-else-if="item.type === 'message'"
            :favorite="favoriteIdSet.has(item.message.id)"
            :message="item.message"
            :is-mine="isMine(item.message.senderId)"
            :is-group-chat="isGroupChat"
            :is-group-start="item.isGroupStart"
            :is-group-end="item.isGroupEnd"
            :compact="compact"
            :show-avatar="showAvatar"
            :show-timestamp="showTimestamp"
            :show-read-receipt="showReadReceipt"
            :is-voice-playing="playingVoiceId === item.message.id"
            :voice-progress="
              playingVoiceId === item.message.id ? voiceProgress : 0
            "
            :voice-elapsed="
              playingVoiceId === item.message.id ? voiceElapsed : 0
            "
            :is-voice-unplayed="
              item.message.type === 'voice' &&
              !isMine(item.message.senderId) &&
              !playedVoiceIds.has(item.message.id)
            "
            :selection-mode="selectionMode"
            :selected="selectedIdSet.has(item.message.id)"
            :highlighted="highlightedMessageId === item.message.id"
            :highlight-keyword="highlightKeyword"
            @retry="$emit('retry', item.message)"
            @recall="$emit('recall', item.message)"
            @re-edit-recalled="(text) => $emit('reEditRecalled', text)"
            @delete="$emit('delete', item.message)"
            @copy="$emit('copy', item.message)"
            @reply="$emit('reply', item.message)"
            @edit="$emit('edit', item.message)"
            @forward="$emit('forward', item.message)"
            @open-forward-detail="$emit('openForwardDetail', item.message)"
            @enter-multi-select="$emit('enterMultiSelect', item.message)"
            @toggle-select="$emit('toggleSelect', item.message.id)"
            @mention-user="(name) => $emit('mentionUser', name)"
            @locate-reply="handleLocateReply"
            @toggle-voice="toggleVoicePlay(item.message)"
            @favorite="$emit('favorite', item.message)"
            @reaction="
              (emoji: string) => $emit('reaction', item.message, emoji)
            "
            @preview-image="(url: string) => $emit('previewImage', url)"
            @download="$emit('download', item.message)"
            @show-user="(user) => $emit('showUser', user)"
          />

          <!-- 对方正在输入 -->
          <div
            v-else
            class="flex items-center gap-10 px-6 py-6"
            aria-live="polite"
          >
            <a-avatar :src="conversationAvatar" :size="36" round />
            <div
              class="typing-bubble rounded-12 rounded-tl-3px bg-secondary px-13 py-10 shadow-xs"
            >
              <span />
              <span />
              <span />
            </div>
          </div>
        </template>
        <template #empty>
          <Empty />
        </template>
      </VirtualList>

      <Unread
        :show="showUnread"
        :count="unreadCount"
        @locate="scrollToFirstUnread"
      />
      <ScrollToBottom
        :show="showScrollButton"
        :new-count="newIncomingCount"
        @click="scrollToBottom()"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { message as antMessage } from 'antdv-next'
import { Icon } from '@/components/icon'
import MessageItem from './message-item.vue'
import { Empty, ScrollToBottom, Unread } from './components'
import { useMessageList } from './hooks'
import { VirtualList } from '../../common'
import type { Message, MessageListEmits } from '../../types'

interface Props {
  messages?: Message[]
  loading?: boolean
  typing?: boolean
  compact?: boolean
  isGroupChat?: boolean
  conversationAvatar?: string
  hasMoreHistory?: boolean
  loadingHistory?: boolean
  filtered?: boolean
  favoriteMessageIds?: string[]
  selectedMessageIds?: string[]
  selectionMode?: boolean
  highlightKeyword?: string
  unreadCount?: number
  showAvatar?: boolean
  showTimestamp?: boolean
  showReadReceipt?: boolean
}

interface VirtualListExpose {
  getScrollElement: () => HTMLElement | null
  scrollToIndex: (
    index: number,
    align?: 'auto' | 'start' | 'center' | 'end'
  ) => void
}

const props = withDefaults(defineProps<Props>(), {
  messages: () => [],
  loading: false,
  typing: false,
  compact: false,
  isGroupChat: false,
  conversationAvatar: '',
  hasMoreHistory: false,
  loadingHistory: false,
  filtered: false,
  favoriteMessageIds: () => [],
  selectedMessageIds: () => [],
  selectionMode: false,
  highlightKeyword: '',
  unreadCount: 0,
  showAvatar: true,
  showTimestamp: true,
  showReadReceipt: true,
})

const emits = defineEmits<MessageListEmits>()

const virtualListRef = ref<VirtualListExpose | null>(null)
const favoriteIdSet = computed(() => new Set(props.favoriteMessageIds))
const selectedIdSet = computed(() => new Set(props.selectedMessageIds))

// 互斥语音播放状态：同一时间仅播放一条语音并实时推进波形进度
const playingVoiceId = shallowRef('')
const voiceElapsed = shallowRef(0)
const voiceProgress = shallowRef(0)
const playedVoiceIds = ref(new Set<string>())
let voiceTimer: number | undefined

function stopVoicePlay() {
  if (voiceTimer !== undefined) {
    window.clearInterval(voiceTimer)
    voiceTimer = undefined
  }
  playingVoiceId.value = ''
  voiceElapsed.value = 0
  voiceProgress.value = 0
}

function toggleVoicePlay(target: Message) {
  if (playingVoiceId.value === target.id) {
    stopVoicePlay()
    return
  }

  stopVoicePlay()
  const duration = Math.max(1, Number.parseInt(target.content, 10) || 1)
  playingVoiceId.value = target.id
  playedVoiceIds.value.add(target.id)

  const startedAt = Date.now()
  voiceTimer = window.setInterval(() => {
    const elapsedSec = (Date.now() - startedAt) / 1000
    if (elapsedSec >= duration) {
      stopVoicePlay()
      return
    }
    voiceElapsed.value = elapsedSec
    voiceProgress.value = Math.min(1, elapsedSec / duration)
  }, 100)
}

const {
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
} = useMessageList({
  messages: () => props.messages,
  unreadCount: () => props.unreadCount,
  typing: () => props.typing,
  compact: () => props.compact,
  hasMoreHistory: () => props.hasMoreHistory,
  filtered: () => props.filtered,
  getScrollElement: () => virtualListRef.value?.getScrollElement() ?? null,
  scrollToIndex: (index, align) =>
    virtualListRef.value?.scrollToIndex(index, align),
  onScrollToBottom: () => emits('scrollToBottom'),
  onUnreadClear: () => emits('unreadClear'),
})

function handleLocateReply(messageId: string) {
  const located = scrollToMessage(messageId)
  if (!located) {
    antMessage.info('原消息已被删除或未加载，可尝试查看更多历史消息')
  }
}

const isMine = (senderId: string) => senderId === 'me'

onBeforeUnmount(stopVoicePlay)

defineExpose({
  scrollToBottom,
  scrollToMessage,
})
</script>

<style scoped>
.typing-bubble {
  display: inline-flex;
  gap: 4px;
  align-items: center;
}

.typing-bubble span {
  width: 5px;
  height: 5px;
  background-color: rgb(var(--w-text-secondary));
  border-radius: 50%;
  animation: typing-bounce 1200ms var(--w-motion-ease) infinite;
}

.typing-bubble span:nth-child(2) {
  animation-delay: 160ms;
}

.typing-bubble span:nth-child(3) {
  animation-delay: 320ms;
}

@keyframes typing-bounce {
  0%,
  80%,
  100% {
    opacity: 0.35;
    transform: translateY(0);
  }

  40% {
    opacity: 1;
    transform: translateY(-3px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .typing-bubble span {
    animation: none;
  }
}
</style>
