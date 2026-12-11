<template>
  <div
    class="message-row min-w-0 px-10 transition-colors"
    :class="[
      compact ? 'py-2' : isGroupStart ? 'py-10' : 'py-2',
      highlighted ? 'is-highlighted' : '',
      selectionMode && isSelectable
        ? 'cursor-pointer hover:bg-hover/60 rounded-8'
        : '',
      selected ? 'my-2 rounded-8 bg-primary/8' : '',
    ]"
    @click="handleRowClick"
  >
    <!-- 撤回 / 系统消息居中提示 -->
    <div
      v-if="isStandaloneNotice"
      class="flex items-center justify-center py-4"
    >
      <div
        class="inline-flex flex-wrap items-center justify-center gap-6 rounded-full bg-secondary/80 px-12 py-4 text-xs text-secondary"
      >
        <span>{{
          message.recalled ? '你撤回了一条消息' : message.content
        }}</span>
        <button
          v-if="message.recalled && message.recalledContent"
          type="button"
          class="button h-auto border-0 bg-transparent p-0 text-xs text-primary font-500 hover:underline"
          @click.stop="emits('reEditRecalled', message.recalledContent)"
        >
          重新编辑
        </button>
      </div>
    </div>

    <!-- 普通消息气泡行 -->
    <a-dropdown
      v-else
      v-model:open="contextMenuOpen"
      :trigger="selectionMode ? [] : ['contextmenu']"
      :menu="messageActionMenu"
    >
      <div
        class="group relative flex items-start gap-10"
        :aria-label="`${message.senderInfo?.name ?? '未知用户'}的消息`"
        @contextmenu.prevent.stop
      >
        <!-- 多选复选框：统一左对齐成列 -->
        <div v-if="selectionMode" class="mt-8 shrink-0 flex-center">
          <span
            class="size-18 flex-center rounded-full border-1 transition-colors"
            :class="
              selected
                ? 'border-primary bg-primary text-white'
                : 'border-regular bg-container'
            "
          >
            <Icon v-if="selected" name="i-lucide:check" :size="11" />
          </span>
        </div>

        <div
          class="min-w-0 flex-1 flex items-start gap-10"
          :class="isMine ? 'flex-row-reverse' : 'flex-row'"
        >
          <!-- 头像列：同一发送者连续消息保留对齐占位 -->
          <template v-if="showAvatar">
            <button
              v-if="isGroupStart"
              type="button"
              class="button size-36 shrink-0 rounded-full transition-transform hover:scale-105 focus-visible:(outline-2 outline-primary outline-offset-2)"
              :disabled="!message.senderInfo"
              :title="
                message.senderInfo
                  ? `查看${message.senderInfo.name}资料`
                  : '暂无用户资料'
              "
              :aria-label="
                message.senderInfo
                  ? `查看${message.senderInfo.name}资料`
                  : '暂无用户资料'
              "
              @click.stop="handleUserClick"
            >
              <a-avatar
                :src="message.senderInfo?.avatar || DEFAULT_AVATAR"
                :size="36"
                round
              />
            </button>
            <span v-else class="w-36 shrink-0" aria-hidden="true" />
          </template>

          <!-- 主内容区 -->
          <div
            class="min-w-0 max-w-[70%] flex flex-col gap-5"
            :class="isMine ? 'items-end' : 'items-start'"
          >
            <!-- 发送人名称（群聊首条或接收方首条展示） -->
            <div
              v-if="
                !isMine &&
                isGroupStart &&
                (isGroupChat || message.senderInfo?.name)
              "
              class="flex items-center gap-6 px-2 text-xs text-secondary"
            >
              <span class="font-500">{{ message.senderInfo?.name }}</span>
              <button
                v-if="isGroupChat && message.senderInfo?.name && !selectionMode"
                type="button"
                class="button h-18 rounded-4 px-4 text-11px text-placeholder opacity-0 transition-opacity group-hover:opacity-100 hover:(bg-primary/10 text-primary)"
                :title="`@${message.senderInfo.name}`"
                @click.stop="emits('mentionUser', message.senderInfo.name)"
              >
                @TA
              </button>
            </div>

            <!-- 引用回复块（点击定位原消息） -->
            <button
              v-if="message.replyInfo"
              type="button"
              class="button max-w-full flex items-center gap-6 rounded-6 border-0 border-l-2 border-primary bg-secondary/75 px-9 py-5 text-left text-xs text-secondary transition-colors hover:(bg-hover text-main)"
              title="点击定位到原消息"
              @click.stop="handleLocateReply"
            >
              <Icon
                name="i-lucide:corner-up-left"
                :size="12"
                class="shrink-0 text-primary"
              />
              <span class="shrink-0 text-primary font-500">
                {{ message.replyInfo.senderName || '原消息' }}：
              </span>
              <span class="min-w-0 truncate">
                {{ message.replyInfo.content }}
              </span>
            </button>

            <!-- 气泡 + 绝对定位悬浮快捷操作条（不挤压气泡宽度，不裁切顶部） -->
            <div class="relative max-w-full">
              <div
                class="min-w-0 max-w-full break-words shadow-xs transition-shadow"
                :class="[
                  bubblePaddingClass,
                  bubbleToneClass,
                  bubbleRadiusClass,
                ]"
              >
                <component
                  :is="contentView.component"
                  v-bind="contentView.props"
                  v-on="contentView.on"
                />
              </div>

              <!-- 悬浮快捷操作条（带无缝 hover 桥接） -->
              <div
                v-if="!selectionMode"
                class="absolute top-3 z-10 transition-opacity duration-150"
                :class="[
                  isMine ? 'right-full pr-6' : 'left-full pl-6',
                  isHoverToolbarPinned
                    ? 'opacity-100 pointer-events-auto'
                    : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto',
                ]"
                @click.stop
              >
                <div
                  class="flex items-center gap-3 whitespace-nowrap rounded-10 b-1-muted bg-container px-6 py-4 shadow-sm"
                >
                  <div class="hidden items-center gap-2 xl:flex">
                    <button
                      v-for="emoji in topQuickEmojis"
                      :key="emoji"
                      type="button"
                      class="button size-32 rounded-6 text-base transition-transform hover:(scale-110 bg-hover)"
                      :title="`回应 ${emoji}`"
                      :aria-label="`回应 ${emoji}`"
                      @click="handleReaction(emoji)"
                    >
                      {{ emoji }}
                    </button>
                  </div>

                  <a-popover
                    v-model:open="emojiPopoverOpen"
                    trigger="click"
                    placement="top"
                    :arrow="false"
                  >
                    <template #content>
                      <div class="grid grid-cols-8 gap-5 p-3">
                        <button
                          v-for="emoji in quickEmojis"
                          :key="emoji"
                          type="button"
                          class="button size-34 rounded-6 text-xl transition-transform hover:(scale-110 bg-hover)"
                          :aria-label="`回应 ${emoji}`"
                          @click="handleReaction(emoji)"
                        >
                          {{ emoji }}
                        </button>
                      </div>
                    </template>
                    <button
                      type="button"
                      class="button size-32 rounded-6 text-secondary transition-colors hover:(bg-hover text-primary)"
                      title="表情回应"
                      aria-label="表情回应"
                    >
                      <Icon name="i-lucide:smile-plus" :size="18" />
                    </button>
                  </a-popover>

                  <span class="mx-2 h-16 w-1 bg-muted" aria-hidden="true" />

                  <button
                    type="button"
                    class="button size-32 rounded-6 text-secondary transition-colors hover:(bg-hover text-primary)"
                    title="回复"
                    aria-label="回复消息"
                    @click="emits('reply')"
                  >
                    <Icon name="i-lucide:reply" :size="18" />
                  </button>

                  <button
                    type="button"
                    class="button size-32 rounded-6 text-secondary transition-colors hover:(bg-hover text-primary)"
                    title="转发"
                    aria-label="转发消息"
                    @click="emits('forward')"
                  >
                    <Icon name="i-lucide:forward" :size="18" />
                  </button>

                  <a-dropdown
                    v-model:open="moreMenuOpen"
                    :trigger="['click']"
                    :menu="messageActionMenu"
                  >
                    <button
                      type="button"
                      class="button size-32 rounded-6 text-secondary transition-colors hover:(bg-hover text-primary)"
                      title="更多操作"
                      aria-label="更多消息操作"
                    >
                      <Icon name="i-lucide:ellipsis" :size="18" />
                    </button>
                  </a-dropdown>
                </div>
              </div>
            </div>

            <!-- 表情回应列表 -->
            <div
              v-if="message.reactions?.length"
              class="flex flex-wrap gap-5 px-2"
            >
              <button
                v-for="reaction in message.reactions"
                :key="reaction.emoji"
                type="button"
                class="flex items-center gap-4 rounded-full border-1 px-7 py-2 text-xs cursor-pointer transition-colors focus-visible:(outline-2 outline-primary outline-offset-2)"
                :class="
                  reaction.users.includes('me')
                    ? 'border-primary/40 bg-primary/10 text-primary font-500'
                    : 'border-muted bg-container text-secondary hover:bg-hover'
                "
                :title="formatReactionTooltip(reaction)"
                :aria-label="`${reaction.emoji} ${reaction.count} 人回应`"
                @click.stop="emits('reaction', reaction.emoji)"
              >
                <span class="text-13px leading-none">{{ reaction.emoji }}</span>
                <span class="tabular-nums">{{ reaction.count }}</span>
              </button>
            </div>

            <!-- 底部元信息：时间、已编辑、收藏标记、发送/已读回执、失败重试 -->
            <div
              v-if="shouldShowFooter"
              class="flex items-center gap-8 px-2 text-11px text-placeholder"
            >
              <span v-if="showTimestamp" class="whitespace-nowrap tabular-nums">
                {{ message.timestamp }}
              </span>
              <span v-if="message.editedAt" class="text-secondary">已编辑</span>

              <button
                v-if="favorite"
                type="button"
                class="button relative size-20 rounded-full bg-warning/10 text-warning transition-transform hover:scale-105"
                title="取消收藏"
                aria-label="取消收藏消息"
                @click.stop="handleFavoriteToggle"
              >
                <Icon name="i-lucide:star" :size="11" class="fill-current" />
              </button>

              <Transition name="fade-pop">
                <span
                  v-if="favoritePulse"
                  class="whitespace-nowrap rounded-full bg-warning/10 px-6 py-1 text-10px text-warning"
                >
                  {{ favoritePulseText }}
                </span>
              </Transition>

              <div v-if="isMine" class="flex items-center gap-3">
                <Icon
                  v-if="message.status === 'sending'"
                  name="i-lucide:loader-2"
                  :size="12"
                  class="text-secondary animate-spin"
                />
                <Icon
                  v-else-if="
                    message.status === 'sent' ||
                    (message.status === 'read' && !showReadReceipt)
                  "
                  name="i-lucide:check"
                  :size="12"
                  class="text-placeholder"
                />
                <span
                  v-else-if="message.status === 'read' && showReadReceipt"
                  class="inline-flex items-center gap-2 text-primary"
                  title="对方已读"
                >
                  <Icon name="i-lucide:check-check" :size="12" />
                </span>
                <button
                  v-else-if="message.status === 'failed'"
                  type="button"
                  class="button h-20 gap-3 rounded-4 bg-error/10 px-6 text-11px text-error hover:bg-error/18"
                  title="点击重试发送"
                  aria-label="重新发送失败消息"
                  @click.stop="emits('retry')"
                >
                  <Icon name="i-lucide:alert-circle" :size="12" />
                  <span>重发</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </a-dropdown>
  </div>
</template>

<script setup lang="ts">
import type { MenuProps } from 'antdv-next'
import type { Component } from 'vue'
import { Icon } from '@/components/icon'
import TextContent from './message/text.vue'
import ImageContent from './message/image.vue'
import EmojiContent from './message/emoji.vue'
import VoiceContent from './message/voice.vue'
import FileContent from './message/file.vue'
import ForwardContent from './message/forward.vue'
import CustomContent from './message/custom.vue'
import type { Message, MessageItemEmits, MessageReaction } from '../../types'
import { DEFAULT_AVATAR } from '../../../utils'

interface Props {
  /**
   * @desc 是否已收藏
   * @default false
   */
  favorite?: boolean
  /**
   * @desc 消息实体
   */
  message: Message
  /**
   * @desc 是否为当前用户发送
   */
  isMine: boolean
  /**
   * @desc 是否处于群聊会话
   * @default false
   */
  isGroupChat?: boolean
  /**
   * @desc 是否为连续同发送者消息组的首条
   * @default true
   */
  isGroupStart?: boolean
  /**
   * @desc 是否为连续同发送者消息组的末条
   * @default true
   */
  isGroupEnd?: boolean
  /**
   * @desc 是否紧凑模式
   * @default false
   */
  compact?: boolean
  /**
   * @desc 是否显示头像
   * @default true
   */
  showAvatar?: boolean
  /**
   * @desc 是否显示时间戳
   * @default true
   */
  showTimestamp?: boolean
  /**
   * @desc 是否展示已读回执
   * @default true
   */
  showReadReceipt?: boolean
  /**
   * @desc 是否正在播放当前语音消息
   * @default false
   */
  isVoicePlaying?: boolean
  /**
   * @desc 当前语音播放进度（0 到 1）
   * @default 0
   */
  voiceProgress?: number
  /**
   * @desc 当前语音已播放秒数
   * @default 0
   */
  voiceElapsed?: number
  /**
   * @desc 语音消息是否未播放
   * @default false
   */
  isVoiceUnplayed?: boolean
  /**
   * @desc 是否处于多选模式
   * @default false
   */
  selectionMode?: boolean
  /**
   * @desc 多选模式下当前消息是否被选中
   * @default false
   */
  selected?: boolean
  /**
   * @desc 是否正在执行定位高亮闪烁
   * @default false
   */
  highlighted?: boolean
  /**
   * @desc 会话内搜索高亮关键词
   * @default ''
   */
  highlightKeyword?: string
}

const props = withDefaults(defineProps<Props>(), {
  favorite: false,
  isGroupChat: false,
  isGroupStart: true,
  isGroupEnd: true,
  compact: false,
  showAvatar: true,
  showTimestamp: true,
  showReadReceipt: true,
  isVoicePlaying: false,
  voiceProgress: 0,
  voiceElapsed: 0,
  isVoiceUnplayed: false,
  selectionMode: false,
  selected: false,
  highlighted: false,
  highlightKeyword: '',
})

const emits = defineEmits<MessageItemEmits>()

const emojiPopoverOpen = shallowRef(false)
const moreMenuOpen = shallowRef(false)
const contextMenuOpen = shallowRef(false)
const favoritePulse = shallowRef(false)
const favoritePulseText = shallowRef('')
let favoritePulseTimer: number | undefined

const topQuickEmojis = ['👍', '❤️', '😂']
const quickEmojis = ['👍', '❤️', '😊', '😂', '🎉', '🤔', '🔥', '🙏']

const isStandaloneNotice = computed(() =>
  Boolean(props.message.recalled || props.message.type === 'system')
)
const isSelectable = computed(() => !isStandaloneNotice.value)
const isHoverToolbarPinned = computed(
  () => emojiPopoverOpen.value || moreMenuOpen.value || contextMenuOpen.value
)

const bubblePaddingClass = computed(() => {
  if (props.message.type === 'image') return 'p-3'
  if (props.message.type === 'emoji') return 'px-10 py-6'
  return 'px-12 py-8'
})

const bubbleToneClass = computed(() => {
  if (props.message.type === 'image' || props.message.type === 'emoji') {
    return props.isMine
      ? 'bg-primary/10 text-main'
      : 'bg-secondary/75 text-main'
  }
  return props.isMine ? 'bg-primary text-white' : 'bg-secondary text-main'
})

const bubbleRadiusClass = computed(() => {
  if (props.isMine) {
    return props.isGroupStart ? 'rounded-12 rounded-tr-3px' : 'rounded-12'
  }
  return props.isGroupStart ? 'rounded-12 rounded-tl-3px' : 'rounded-12'
})

/** 消息类型与内容组件的映射,未命中的类型交给 CustomContent 兜底 */
const CONTENT_COMPONENTS: Partial<Record<Message['type'], Component>> = {
  text: TextContent,
  image: ImageContent,
  emoji: EmojiContent,
  voice: VoiceContent,
  file: FileContent,
  forward: ForwardContent,
}

/**
 * 消息内容视图
 *
 * 各内容组件的 props 与事件差异较大,因此按消息类型精确构造,
 * 而不是把全部 props 一股脑透传(多余属性会落到组件根元素上)。
 */
const contentView = computed(() => {
  const { message, isMine } = props
  const content = message.content
  const component = CONTENT_COMPONENTS[message.type] ?? CustomContent

  switch (message.type) {
    case 'text':
      return {
        component,
        props: {
          content,
          isMine,
          highlightKeyword: props.highlightKeyword,
        },
        on: {},
      }
    case 'image':
      return { component, props: { content }, on: { preview: previewImage } }
    case 'voice':
      return {
        component,
        props: {
          content,
          isPlaying: props.isVoicePlaying,
          progress: props.voiceProgress,
          elapsed: props.voiceElapsed,
          isUnplayed: props.isVoiceUnplayed,
          transcript: message.voiceTranscript,
          isMine,
        },
        on: { 'toggle-play': () => emits('toggleVoice') },
      }
    case 'file':
      return {
        component,
        props: { content, fileInfo: message.fileInfo, isMine },
        on: { download: () => emits('download') },
      }
    case 'forward':
      return {
        component,
        props: { content, forwardInfo: message.forwardInfo, isMine },
        on: { open: () => emits('openForwardDetail') },
      }
    default:
      return { component, props: { content }, on: {} }
  }
})

const shouldShowFooter = computed(
  () =>
    props.isGroupEnd ||
    props.favorite ||
    Boolean(props.message.editedAt) ||
    props.message.status === 'failed' ||
    props.message.status === 'sending' ||
    favoritePulse.value
)

const messageActionItems = computed<MenuProps['items']>(() => {
  const items: MenuProps['items'] = [
    {
      key: 'reply',
      label: '回复',
      icon: renderMenuIcon('i-lucide:reply'),
    },
    {
      key: 'copy',
      label: props.message.type === 'voice' ? '复制文字' : '复制',
      icon: renderMenuIcon('i-lucide:copy'),
    },
    {
      key: 'forward',
      label: '转发',
      icon: renderMenuIcon('i-lucide:forward'),
    },
    {
      key: 'favorite',
      label: props.favorite ? '取消收藏' : '收藏消息',
      icon: renderMenuIcon(
        props.favorite ? 'i-lucide:star-off' : 'i-lucide:star'
      ),
    },
    {
      key: 'multiSelect',
      label: '多选',
      icon: renderMenuIcon('i-lucide:check-square'),
    },
  ]

  if (props.isGroupChat && !props.isMine && props.message.senderInfo?.name) {
    items.push({
      key: 'mention',
      label: `@${props.message.senderInfo.name}`,
      icon: renderMenuIcon('i-lucide:at-sign'),
    })
  }

  if (props.message.type === 'file') {
    items.push({
      key: 'download',
      label: '下载文件',
      icon: renderMenuIcon('i-lucide:download'),
    })
  }

  if (props.isMine && props.message.type === 'text') {
    items.push({
      key: 'edit',
      label: '编辑',
      icon: renderMenuIcon('i-lucide:pencil'),
    })
  }

  if (props.isMine) {
    items.push({
      key: 'recall',
      label: '撤回',
      icon: renderMenuIcon('i-lucide:undo-2'),
    })
  }

  items.push(
    {
      type: 'divider',
    },
    {
      key: 'delete',
      label: '删除',
      danger: true,
      icon: renderMenuIcon('i-lucide:trash-2'),
    }
  )

  return items
})

const messageActionMenu = computed(() => ({
  items: messageActionItems.value,
  onClick: ({ key }: { key: string }) => handleAction(key),
}))

function renderMenuIcon(name: string) {
  return () => h(Icon, { name, size: 15 })
}

function previewImage(url: string) {
  if (props.selectionMode) return
  emits('previewImage', url)
}

function handleUserClick() {
  if (props.selectionMode || !props.message.senderInfo) return
  emits('showUser', props.message.senderInfo)
}

function handleRowClick() {
  if (props.selectionMode && isSelectable.value) {
    emits('toggleSelect')
  }
}

function handleLocateReply() {
  if (!props.message.replyTo || props.selectionMode) return
  emits('locateReply', props.message.replyTo)
}

function handleReaction(emoji: string) {
  emojiPopoverOpen.value = false
  emits('reaction', emoji)
}

function formatReactionTooltip(reaction: MessageReaction) {
  const names = reaction.users.map((id) => (id === 'me' ? '我' : `成员 ${id}`))
  return `${names.slice(0, 4).join('、')}${names.length > 4 ? ` 等 ${reaction.count} 人` : ''} 回应了 ${reaction.emoji}`
}

function handleFavoriteToggle() {
  favoritePulseText.value = props.favorite ? '已取消收藏' : '已收藏'
  favoritePulse.value = true
  if (favoritePulseTimer) window.clearTimeout(favoritePulseTimer)
  favoritePulseTimer = window.setTimeout(() => {
    favoritePulse.value = false
    favoritePulseTimer = undefined
  }, 1000)
  emits('favorite')
}

function handleAction(key: string) {
  contextMenuOpen.value = false
  moreMenuOpen.value = false

  switch (key) {
    case 'reply':
      emits('reply')
      break
    case 'copy':
      emits('copy')
      break
    case 'forward':
      emits('forward')
      break
    case 'favorite':
      handleFavoriteToggle()
      break
    case 'multiSelect':
      emits('enterMultiSelect')
      break
    case 'mention':
      if (props.message.senderInfo?.name) {
        emits('mentionUser', props.message.senderInfo.name)
      }
      break
    case 'download':
      emits('download')
      break
    case 'edit':
      emits('edit')
      break
    case 'recall':
      emits('recall')
      break
    case 'delete':
      emits('delete')
      break
  }
}

onBeforeUnmount(() => {
  if (favoritePulseTimer) window.clearTimeout(favoritePulseTimer)
})
</script>

<style scoped>
.message-row.is-highlighted {
  border-radius: 10px;
  animation: message-locate-pulse 1.8s var(--w-motion-ease) forwards;
}

@keyframes message-locate-pulse {
  0% {
    background-color: rgb(var(--w-color-primary) / 22%);
  }

  60% {
    background-color: rgb(var(--w-color-primary) / 14%);
  }

  100% {
    background-color: transparent;
  }
}

@media (prefers-reduced-motion: reduce) {
  .message-row.is-highlighted {
    background-color: rgb(var(--w-color-primary) / 12%);
    animation: none;
  }
}
</style>
