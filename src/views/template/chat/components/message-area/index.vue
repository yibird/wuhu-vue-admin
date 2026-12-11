<template>
  <main
    ref="areaRef"
    class="relative h-full min-w-0 flex-1 outline-none"
    tabindex="-1"
    @keydown="handleAreaKeydown"
    @dragenter.prevent="handleDragEnter"
    @dragover.prevent="handleDragOver"
    @dragleave.prevent="handleDragLeave"
    @drop.prevent="handleDrop"
  >
    <div class="h-full flex flex-col bg-container">
      <div v-if="!conversation" class="flex-1 flex items-center justify-center">
        <div class="text-center text-regular">
          <Icon
            name="i-lucide:message-circle"
            :size="60"
            class="mb-15 opacity-20"
          />
          <div class="text-lg">选择一个会话开始聊天</div>
          <div class="text-sm mt-5">从左侧列表选择一个会话或发起新会话</div>
        </div>
      </div>

      <template v-else>
        <!-- 会话头部 -->
        <div
          class="h-60 shrink-0 flex items-center justify-between b-b-1-muted px-15"
        >
          <div class="min-w-0 flex items-center gap-10">
            <button
              type="button"
              class="button relative rounded-full p-0"
              :class="
                conversation.type === 'private' && conversation.userInfo
                  ? 'cursor-pointer transition-transform hover:scale-105'
                  : 'cursor-default'
              "
              :title="
                conversation.type === 'private' && conversation.userInfo
                  ? `查看 ${conversation.title} 资料`
                  : conversation.title
              "
              @click="handleHeaderProfileClick"
            >
              <a-avatar :src="conversation.avatar" :size="40" round />
              <span
                v-if="conversation.userInfo?.status"
                class="absolute bottom-0 right-0 size-8 rounded-full b-2-[var(--w-bg-container)]"
                :class="{
                  'bg-success': conversation.userInfo.status === 'online',
                  'bg-fill': conversation.userInfo.status === 'offline',
                  'bg-error': conversation.userInfo.status === 'busy',
                  'bg-warning': conversation.userInfo.status === 'away',
                }"
              />
            </button>
            <div class="min-w-0">
              <div class="truncate text-main font-500">
                {{ conversation.title }}
              </div>
              <div
                class="mt-3 flex flex-wrap items-center gap-6 text-xs text-regular"
              >
                <span>{{ conversationStatus }}</span>
                <span v-if="conversation.pinned" class="conversation-chip">
                  <Icon name="i-lucide:pin" :size="11" />
                  置顶
                </span>
                <span v-if="conversation.muted" class="conversation-chip">
                  <Icon name="i-lucide:bell-off" :size="11" />
                  免打扰
                </span>
                <span
                  v-if="conversation.mentioned"
                  class="conversation-chip text-error"
                >
                  <Icon name="i-lucide:at-sign" :size="11" />
                  有人提到你
                </span>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-4">
            <button
              type="button"
              class="button size-38 rounded-full transition-[background-color,color,transform] active:scale-90"
              :class="
                searchBarOpen
                  ? 'bg-primary/12 text-primary'
                  : 'text-secondary hover:(bg-hover text-primary)'
              "
              title="搜索当前聊天记录 (Ctrl+F)"
              aria-label="搜索当前聊天记录"
              @click="toggleSearchBar"
            >
              <Icon name="i-lucide:search" :size="18" />
            </button>
            <button
              v-if="conversation.type === 'group'"
              type="button"
              class="button size-38 rounded-full text-secondary transition-[background-color,color,transform] hover:(bg-hover text-primary) active:scale-90"
              title="群公告"
              aria-label="打开群公告"
              @click="emits('openGroupPanel', 'announcement')"
            >
              <Icon name="i-lucide:megaphone" :size="18" />
            </button>
            <button
              v-if="conversation.type === 'group'"
              type="button"
              class="button size-38 rounded-full text-secondary transition-[background-color,color,transform] hover:(bg-hover text-primary) active:scale-90"
              title="群成员"
              aria-label="打开群成员列表"
              @click="emits('openGroupPanel', 'members')"
            >
              <Icon name="i-lucide:users" :size="18" />
            </button>
            <button
              type="button"
              class="button size-38 rounded-full text-secondary transition-[background-color,color,transform] hover:(bg-hover text-primary) active:scale-90"
              title="语音通话"
              aria-label="发起语音通话"
              @click="emits('call', 'voice')"
            >
              <Icon name="i-lucide:phone" :size="18" />
            </button>
            <button
              type="button"
              class="button size-38 rounded-full text-secondary transition-[background-color,color,transform] hover:(bg-hover text-primary) active:scale-90"
              title="视频通话"
              aria-label="发起视频通话"
              @click="emits('call', 'video')"
            >
              <Icon name="i-lucide:video" :size="18" />
            </button>
            <a-dropdown
              :trigger="['click']"
              :menu="{ items: headerActionItems, onClick: handleHeaderAction }"
            >
              <button
                type="button"
                class="button size-38 rounded-full text-secondary hover:(bg-hover text-primary)"
                title="更多"
                aria-label="打开会话更多操作"
              >
                <Icon name="i-lucide:more-vertical" :size="18" />
              </button>
            </a-dropdown>
          </div>
        </div>

        <!-- 群公告置顶横幅 -->
        <div
          v-if="visibleGroupAnnouncement"
          class="shrink-0 flex items-center justify-between gap-10 b-b-1-muted bg-primary/6 px-15 py-7 text-xs"
        >
          <button
            type="button"
            class="button min-w-0 flex-1 justify-start gap-8 border-0 bg-transparent p-0 text-left text-main hover:text-primary"
            @click="emits('openGroupPanel', 'announcement')"
          >
            <Icon
              name="i-lucide:megaphone"
              :size="14"
              class="shrink-0 text-primary"
            />
            <span class="shrink-0 text-primary font-500">群公告</span>
            <span class="min-w-0 truncate text-secondary">
              {{ visibleGroupAnnouncement.content }}
            </span>
          </button>
          <button
            type="button"
            class="button size-22 shrink-0 rounded-4 text-placeholder hover:(bg-white text-main)"
            title="收起群公告条"
            aria-label="收起群公告条"
            @click="dismissGroupAnnouncement"
          >
            <Icon name="i-lucide:x" :size="13" />
          </button>
        </div>

        <!-- 会话内搜索与分类筛选条 -->
        <ChatSearchBar
          v-if="searchBarOpen"
          ref="searchBarRef"
          v-model:keyword="searchKeyword"
          v-model:filter-type="filterType"
          :match-count="matchedMessageIds.length"
          :active-match-index="activeMatchIndex"
          @prev="stepSearchMatch(-1)"
          @next="stepSearchMatch(1)"
          @close="closeSearchBar"
        />

        <!-- 分类筛选状态提示 -->
        <div
          v-if="filterType !== 'all'"
          class="shrink-0 flex items-center justify-between b-b-1-muted bg-container px-15 py-6 text-xs text-secondary"
        >
          <span>
            当前筛选：{{ activeFilterLabel }}（共
            {{ displayedMessages.length }} 条）
          </span>
          <button
            type="button"
            class="button h-22 rounded-4 px-6 text-xs text-primary hover:bg-primary/10"
            @click="filterType = 'all'"
          >
            返回全部消息
          </button>
        </div>

        <!-- 消息流区域 -->
        <Transition
          name="fade-slide-right"
          mode="out-in"
          @after-enter="flushPendingLocate"
        >
          <div :key="conversation.id" class="min-h-0 flex-1 overflow-hidden">
            <MessageList
              ref="messageListRef"
              :favorite-message-ids="favoriteMessageIds"
              :selected-message-ids="selectedMessageIds"
              :selection-mode="selectionMode"
              :messages="displayedMessages"
              :typing="typing && filterType === 'all'"
              :unread-count="unreadCount"
              :is-group-chat="conversation.type === 'group'"
              :conversation-avatar="conversation.avatar"
              :has-more-history="hasMoreHistory"
              :loading-history="loadingHistory"
              :filtered="filterType !== 'all'"
              :highlight-keyword="searchBarOpen ? searchKeyword : ''"
              :compact="settings.compactMode"
              :show-avatar="settings.showAvatar"
              :show-timestamp="settings.showTimestamp"
              :show-read-receipt="settings.readReceipt"
              @retry="(message) => emits('retryMessage', message)"
              @recall="(message) => emits('recallMessage', message)"
              @re-edit-recalled="handleReEditRecalled"
              @delete="(message) => emits('deleteMessage', message)"
              @copy="(message) => emits('copyMessage', message)"
              @reply="handleReply"
              @edit="handleEdit"
              @forward="openSingleForward"
              @open-forward-detail="openForwardDetail"
              @enter-multi-select="enterMultiSelect"
              @toggle-select="toggleSelectMessage"
              @mention-user="handleMentionUser"
              @favorite="(message) => emits('toggleFavorite', message)"
              @reaction="
                (message, emoji) => emits('reactionMessage', message, emoji)
              "
              @preview-image="(url) => emits('previewImage', url)"
              @download="(message) => emits('downloadMessage', message)"
              @show-user="(user) => emits('showUser', user)"
              @load-more="emits('loadMoreHistory')"
              @scroll-to-bottom="handleScrollToBottom"
              @unread-clear="emits('unreadClear')"
            />
          </div>
        </Transition>

        <!-- 底部区域：多选操作栏 或 消息编辑器 -->
        <div class="shrink-0 b-t-1-muted">
          <MultiSelectBar
            v-if="selectionMode"
            :selected-count="selectedMessageIds.length"
            :total-selectable="selectableMessages.length"
            @toggle-all="toggleSelectAll"
            @forward="openBatchForward"
            @favorite="handleBatchFavorite"
            @delete="handleBatchDelete"
            @cancel="exitMultiSelect"
          />

          <MessageEditor
            v-else
            ref="editorRef"
            :conversation-id="conversation.id"
            :reply-message="replyMessage"
            :edit-message="editMessage"
            :settings="settings"
            :draft="draft"
            :is-group-chat="conversation.type === 'group'"
            :group-members="conversation.groupInfo?.members ?? []"
            @send="handleSend"
            @typing="emits('typing')"
            @stop-typing="emits('stopTyping')"
            @cancel-compose="clearComposeContext"
            @draft-change="(value) => emits('draftChange', value)"
            @edit-last-message="handleEditLastMessage"
          />
        </div>
      </template>
    </div>

    <!-- 全区域文件/图片拖拽遮罩 -->
    <Transition name="fade">
      <div
        v-if="isDraggingFiles && conversation && !selectionMode"
        class="pointer-events-none absolute inset-12 z-30 flex-col flex-center gap-10 rounded-12 border-2 border-dashed border-primary bg-container/92 backdrop-blur-xs"
      >
        <span
          class="size-54 flex-center rounded-full bg-primary/12 text-primary"
        >
          <Icon name="i-lucide:upload-cloud" :size="26" />
        </span>
        <div class="text-base text-main font-600">
          松开鼠标，添加到「{{ conversation.title }}」
        </div>
        <div class="text-xs text-secondary">
          支持图片预览发送与各类文档附件直传
        </div>
      </div>
    </Transition>

    <ForwardModal
      v-model:open="forwardModalOpen"
      :conversations="conversations"
      :messages="forwardingMessages"
      :mode="forwardingMode"
      @confirm="handleForwardConfirm"
    />

    <ForwardDetailModal
      v-model:open="forwardDetailOpen"
      :message="activeForwardDetail"
    />
  </main>
</template>

<script setup lang="ts">
import type { MenuProps } from 'antdv-next'
import { Icon } from '@/components/icon'
import { createDefaultChatSettings } from '../settings/constants'
import { statusText } from '../../utils'
import MessageList from './list/index.vue'
import MessageEditor from './editor/index.vue'
import ChatSearchBar, {
  type ChatMessageFilterType,
} from './components/chat-search-bar.vue'
import MultiSelectBar from './components/multi-select-bar.vue'
import ForwardModal from './components/forward-modal.vue'
import ForwardDetailModal from './components/forward-detail-modal.vue'
import type {
  ChatSendPayload,
  ChatSettings,
  Conversation,
  ForwardMessagesPayload,
  ForwardMode,
  GroupPanelTab,
  Message,
  MessageLocateRequest,
  UserInfo,
} from '../types'

interface Props {
  conversation?: Conversation
  conversations?: Conversation[]
  favoriteMessageIds?: string[]
  messages?: Message[]
  typing?: boolean
  unreadCount?: number
  settings?: ChatSettings
  draft?: string
  hasMoreHistory?: boolean
  loadingHistory?: boolean
  locateRequest?: MessageLocateRequest | null
}

const props = withDefaults(defineProps<Props>(), {
  conversations: () => [],
  messages: () => [],
  favoriteMessageIds: () => [],
  typing: false,
  unreadCount: 0,
  settings: () => createDefaultChatSettings(),
  draft: '',
  hasMoreHistory: false,
  loadingHistory: false,
  locateRequest: null,
})

const emits = defineEmits<{
  send: [message: ChatSendPayload]
  typing: []
  stopTyping: []
  retryMessage: [message: Message]
  recallMessage: [message: Message]
  deleteMessage: [message: Message]
  batchDeleteMessages: [messages: Message[], onDone?: () => void]
  batchFavoriteMessages: [messages: Message[]]
  forwardMessages: [payload: ForwardMessagesPayload]
  copyMessage: [message: Message]
  previewImage: [url: string]
  downloadMessage: [message: Message]
  showUser: [user: UserInfo]
  toggleFavorite: [message: Message]
  reactionMessage: [message: Message, emoji: string]
  call: [type: 'voice' | 'video']
  togglePin: [conversation: Conversation]
  toggleMute: [conversation: Conversation]
  clearMessages: [conversation: Conversation]
  openGroupPanel: [tab: GroupPanelTab]
  loadMoreHistory: []
  draftChange: [value: string]
  unreadClear: []
}>()

const messageListRef = ref<InstanceType<typeof MessageList>>()
const editorRef = ref<InstanceType<typeof MessageEditor>>()
const searchBarRef = ref<InstanceType<typeof ChatSearchBar>>()

const replyMessage = ref<Message | null>(null)
const editMessage = ref<Message | null>(null)

// 群公告横幅收起状态（记录「会话ID + 公告更新时间 + 内容」签名，公告更新后自动再次提示）
const dismissedAnnouncementKeys = ref(new Set<string>())

// 会话内搜索 & 分类筛选状态
const searchBarOpen = shallowRef(false)
const searchKeyword = shallowRef('')
const filterType = shallowRef<ChatMessageFilterType>('all')
const activeMatchIndex = shallowRef(0)

// 多选批量操作状态
const selectionMode = shallowRef(false)
const selectedMessageIds = shallowRef<string[]>([])

// 转发弹窗 & 聊天记录详情弹窗状态
const forwardModalOpen = shallowRef(false)
const forwardingMessages = shallowRef<Message[]>([])
const forwardingMode = shallowRef<ForwardMode>('single')
const forwardDetailOpen = shallowRef(false)
const activeForwardDetail = shallowRef<Message | null>(null)

// 拖拽上传状态
const dragDepth = shallowRef(0)
const isDraggingFiles = computed(() => dragDepth.value > 0)

// 跨会话消息定位队列
const pendingLocateId = shallowRef('')

const favoriteIdSet = computed(() => new Set(props.favoriteMessageIds))

function getAnnouncementDismissKey(conversation: Conversation) {
  const announcement = conversation.groupInfo?.announcement
  if (!announcement) return ''
  return `${conversation.id}:${announcement.updatedAt}:${announcement.content}`
}

const visibleGroupAnnouncement = computed(() => {
  const conv = props.conversation
  if (!conv || conv.type !== 'group' || !conv.groupInfo?.announcement) {
    return null
  }
  if (dismissedAnnouncementKeys.value.has(getAnnouncementDismissKey(conv))) {
    return null
  }
  return conv.groupInfo.announcement
})

const displayedMessages = computed(() => {
  if (filterType.value === 'all') return props.messages
  return props.messages.filter((item) => {
    if (item.recalled || item.type === 'system') return false
    if (filterType.value === 'image') return item.type === 'image'
    if (filterType.value === 'file') return item.type === 'file'
    if (filterType.value === 'favorite') return favoriteIdSet.value.has(item.id)
    return true
  })
})

const activeFilterLabel = computed(() => {
  const labels: Record<ChatMessageFilterType, string> = {
    all: '全部',
    image: '图片消息',
    file: '文件消息',
    favorite: '收藏消息',
  }
  return labels[filterType.value]
})

const matchedMessageIds = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  if (!keyword) return []
  return displayedMessages.value
    .filter((item) => {
      if (item.recalled || item.type === 'system') return false
      return [
        item.content,
        item.fileInfo?.name,
        item.forwardInfo?.title,
        item.voiceTranscript,
        item.senderInfo?.name,
      ].some((field) => field?.toLowerCase().includes(keyword))
    })
    .map((item) => item.id)
})

const selectableMessages = computed(() =>
  displayedMessages.value.filter(
    (item) => !item.recalled && item.type !== 'system'
  )
)

const selectedMessages = computed(() => {
  const idSet = new Set(selectedMessageIds.value)
  return props.messages.filter((item) => idSet.has(item.id))
})

const headerActionItems = computed<MenuProps['items']>(() => [
  {
    key: 'search',
    label: searchBarOpen.value ? '关闭聊天搜索' : '查找聊天记录',
    icon: renderMenuIcon('i-lucide:search'),
  },
  {
    key: 'multiSelect',
    label: selectionMode.value ? '退出多选' : '多选消息',
    icon: renderMenuIcon('i-lucide:check-square'),
  },
  {
    type: 'divider',
  },
  {
    key: 'pin',
    label: props.conversation?.pinned ? '取消置顶' : '置顶会话',
    icon: renderMenuIcon(
      props.conversation?.pinned ? 'i-lucide:pin-off' : 'i-lucide:pin'
    ),
  },
  {
    key: 'mute',
    label: props.conversation?.muted ? '取消免打扰' : '消息免打扰',
    icon: renderMenuIcon(
      props.conversation?.muted ? 'i-lucide:bell' : 'i-lucide:bell-off'
    ),
  },
  {
    type: 'divider',
  },
  {
    key: 'clear',
    label: '清空消息',
    danger: true,
    icon: renderMenuIcon('i-lucide:eraser'),
  },
])

const conversationStatus = computed(() => {
  if (props.typing) return '正在输入…'
  if (props.conversation?.type === 'group') {
    const count = props.conversation.groupInfo?.memberCount ?? 0
    return count > 0 ? `${count} 位成员` : '群聊'
  }
  return statusText(props.conversation?.userInfo?.status)
})

function handleHeaderProfileClick() {
  if (props.conversation?.type === 'private' && props.conversation.userInfo) {
    emits('showUser', props.conversation.userInfo)
  }
}

function dismissGroupAnnouncement() {
  if (!props.conversation) return
  const key = getAnnouncementDismissKey(props.conversation)
  if (key) dismissedAnnouncementKeys.value.add(key)
}

function toggleSearchBar() {
  if (searchBarOpen.value) closeSearchBar()
  else {
    searchBarOpen.value = true
    nextTick(() => searchBarRef.value?.focus())
  }
}

function closeSearchBar() {
  searchBarOpen.value = false
  searchKeyword.value = ''
  filterType.value = 'all'
  activeMatchIndex.value = 0
}

function stepSearchMatch(delta: number) {
  const matches = matchedMessageIds.value
  if (!matches.length) return
  activeMatchIndex.value =
    (activeMatchIndex.value + delta + matches.length) % matches.length
  const targetId = matches[activeMatchIndex.value]
  if (targetId) messageListRef.value?.scrollToMessage(targetId)
}

watch([matchedMessageIds, searchBarOpen], ([matches, isOpen]) => {
  if (!isOpen || !matches.length) {
    activeMatchIndex.value = 0
    return
  }
  // 默认定位到最近一条匹配记录
  activeMatchIndex.value = matches.length - 1
  const targetId = matches[activeMatchIndex.value]
  if (targetId) {
    nextTick(() => messageListRef.value?.scrollToMessage(targetId))
  }
})

function flushPendingLocate() {
  if (!pendingLocateId.value) return
  const targetId = pendingLocateId.value
  nextTick(() => {
    const located = messageListRef.value?.scrollToMessage(targetId)
    if (located) pendingLocateId.value = ''
  })
}

watch(
  () => props.locateRequest,
  (request) => {
    if (!request) return
    filterType.value = 'all'
    pendingLocateId.value = request.messageId
    if (props.conversation?.id === request.conversationId) {
      flushPendingLocate()
    }
  }
)

// 切换会话时重置局部交互态（草稿由父级按会话 ID 维护）
watch(
  () => props.conversation?.id,
  () => {
    clearComposeContext()
    exitMultiSelect()
    closeSearchBar()
    dragDepth.value = 0
  }
)

function handleSend(payload: ChatSendPayload) {
  emits('send', payload)
  clearComposeContext()
  nextTick(() => messageListRef.value?.scrollToBottom())
}

function handleScrollToBottom() {
  messageListRef.value?.scrollToBottom()
}

function handleReply(message: Message) {
  replyMessage.value = message
  editMessage.value = null
  nextTick(() => editorRef.value?.setReply())
}

function handleEdit(message: Message) {
  editMessage.value = message
  replyMessage.value = null
  nextTick(() => editorRef.value?.setEdit(message))
}

function handleEditLastMessage() {
  const lastEditable = [...props.messages]
    .reverse()
    .find(
      (item) => item.senderId === 'me' && item.type === 'text' && !item.recalled
    )
  if (lastEditable) handleEdit(lastEditable)
}

function handleReEditRecalled(content: string) {
  clearComposeContext()
  nextTick(() => editorRef.value?.setDraftText(content))
}

function handleMentionUser(name: string) {
  nextTick(() => editorRef.value?.insertMention(name))
}

function clearComposeContext() {
  replyMessage.value = null
  editMessage.value = null
}

function enterMultiSelect(initialMessage?: Message) {
  clearComposeContext()
  selectionMode.value = true
  selectedMessageIds.value = initialMessage ? [initialMessage.id] : []
}

function exitMultiSelect() {
  selectionMode.value = false
  selectedMessageIds.value = []
}

function toggleSelectMessage(messageId: string) {
  selectedMessageIds.value = selectedMessageIds.value.includes(messageId)
    ? selectedMessageIds.value.filter((id) => id !== messageId)
    : [...selectedMessageIds.value, messageId]
}

function toggleSelectAll() {
  const allIds = selectableMessages.value.map((item) => item.id)
  if (allIds.length > 0 && selectedMessageIds.value.length >= allIds.length) {
    selectedMessageIds.value = []
  } else {
    selectedMessageIds.value = allIds
  }
}

function openSingleForward(message: Message) {
  forwardingMessages.value = [message]
  forwardingMode.value = 'single'
  forwardModalOpen.value = true
}

function openBatchForward(mode: ForwardMode) {
  if (!selectedMessages.value.length) return
  forwardingMessages.value = selectedMessages.value
  forwardingMode.value = mode
  forwardModalOpen.value = true
}

function handleForwardConfirm(payload: ForwardMessagesPayload) {
  emits('forwardMessages', payload)
  if (selectionMode.value) exitMultiSelect()
}

function openForwardDetail(message: Message) {
  activeForwardDetail.value = message
  forwardDetailOpen.value = true
}

function handleBatchFavorite() {
  if (!selectedMessages.value.length) return
  emits('batchFavoriteMessages', selectedMessages.value)
  exitMultiSelect()
}

function handleBatchDelete() {
  if (!selectedMessages.value.length) return
  emits('batchDeleteMessages', selectedMessages.value, exitMultiSelect)
}

function handleAreaKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
    if (!props.conversation) return
    event.preventDefault()
    searchBarOpen.value = true
    nextTick(() => searchBarRef.value?.focus())
    return
  }

  if (event.key === 'Escape') {
    if (selectionMode.value) {
      exitMultiSelect()
    } else if (searchBarOpen.value) {
      closeSearchBar()
    }
  }
}

function hasFilePayload(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files')
}

function handleDragEnter(event: DragEvent) {
  if (!props.conversation || selectionMode.value || !hasFilePayload(event)) {
    return
  }
  dragDepth.value += 1
}

function handleDragOver(event: DragEvent) {
  if (event.dataTransfer && hasFilePayload(event)) {
    event.dataTransfer.dropEffect = 'copy'
  }
}

function handleDragLeave(event: DragEvent) {
  if (!hasFilePayload(event)) return
  dragDepth.value = Math.max(0, dragDepth.value - 1)
}

function handleDrop(event: DragEvent) {
  dragDepth.value = 0
  if (!props.conversation || selectionMode.value) return
  const files = Array.from(event.dataTransfer?.files ?? [])
  if (files.length > 0) {
    editorRef.value?.addDroppedFiles(files)
  }
}

function renderMenuIcon(name: string) {
  return () => h(Icon, { name, size: 15 })
}

function handleHeaderAction({ key }: { key: string }) {
  if (!props.conversation) return

  switch (key) {
    case 'search':
      toggleSearchBar()
      break
    case 'multiSelect':
      if (selectionMode.value) exitMultiSelect()
      else enterMultiSelect()
      break
    case 'pin':
      emits('togglePin', props.conversation)
      break
    case 'mute':
      emits('toggleMute', props.conversation)
      break
    case 'clear':
      emits('clearMessages', props.conversation)
      break
  }
}
</script>

<style scoped>
.conversation-chip {
  display: inline-flex;
  gap: 3px;
  align-items: center;
  padding: 1px 5px;
  color: rgb(var(--w-text-secondary));
  background-color: rgb(var(--w-bg-secondary));
  border-radius: 4px;
}
</style>
