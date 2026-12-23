<template>
  <div
    class="box-border px-15 pt-12 pb-10 [container-type:inline-size] max-[575px]:p-12"
  >
    <FileAttachmentList
      :files="pendingFiles"
      @add="triggerFileInput('file')"
      @remove="removePendingFile"
    />

    <ComposeTip
      :edit-message="editMessage"
      :reply-message="replyMessage"
      @cancel="handleCancelCompose"
    />

    <RecordingBar
      v-if="isRecording"
      :duration="recordingDuration"
      @cancel="cancelRecording"
      @stop="stopRecording"
    />

    <div
      class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-10 max-[575px]:grid-cols-[1fr_auto] max-[575px]:items-center"
    >
      <EditorToolbar
        ref="toolbarRef"
        class="mt-2"
        :recording="isRecording"
        :feedback="feedback"
        :remaining-count="imageRemainingCount"
        @emoji-select="handleEmojiSelect"
        @pick-image="triggerFileInput('image')"
        @pick-file="triggerFileInput('file')"
        @add-images="addImages"
        @extension-select="handleExtensionSelect"
        @toggle-recording="toggleRecording"
      />

      <div class="relative min-w-0 max-[575px]:col-span-2 max-[575px]:order-1">
        <MentionPopover
          v-model:active-index="mentionActiveIndex"
          :open="mentionOpen"
          :candidates="mentionCandidates"
          @select="selectMention"
        />

        <ComposerInput
          ref="composerRef"
          :placeholder="computedPlaceholder"
          :disabled="disabled"
          :enter-to-send="settings.enterToSend"
          :mention-open="mentionOpen"
          :mention-count="mentionCandidates.length"
          @change="handleComposerChange"
          @send="handleSend"
          @typing="emits('typing')"
          @stop-typing="emits('stopTyping')"
          @feedback="showFeedback"
          @caret-change="updateMentionState"
          @escape="handleEscape"
          @edit-last-message="handleEditLastMessage"
          @mention-navigate="handleMentionNavigate"
          @mention-select="handleMentionSelect"
          @mention-close="closeMention"
        />
      </div>

      <div
        class="mt-4 min-w-0 shrink-0 flex items-center justify-end gap-6 max-[575px]:order-3"
      >
        <a-button
          type="primary"
          class="min-w-72 shrink-0"
          :disabled="!canSend"
          @click="handleSend"
        >
          <template #icon>
            <Icon
              :name="editMessage ? 'i-lucide:check' : 'i-lucide:send'"
              :size="16"
            />
          </template>
          {{ editMessage ? '保存' : '发送' }}
        </a-button>
      </div>
    </div>

    <input
      ref="imageInputRef"
      type="file"
      accept="image/*"
      multiple
      class="hidden"
      @change="handleImageSelect"
    />
    <input
      ref="fileInputRef"
      type="file"
      multiple
      class="hidden"
      @change="handleFileSelect"
    />
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { createDefaultChatSettings } from '../../settings/constants'
import { extractFileExtension, getMessageSummary } from '../../../model/message'
import {
  ComposeTip,
  EditorToolbar,
  FileAttachmentList,
  MentionPopover,
  RecordingBar,
} from './components'
import type { MentionCandidate } from './components/mention-popover.vue'
import ComposerInput from './composer-input.vue'
import { MAX_IMAGE_COUNT } from './data'
import { useMessageRecording } from './hooks'
import type { Message, MessageEditorEmits } from '../../types'
import type {
  ComposerPayload,
  EditorAction,
  EditorProps,
  PendingFileAttachment,
} from './types'

const MAX_FILE_COUNT = 5
const MAX_FILE_SIZE = 50 * 1024 * 1024

const props = withDefaults(defineProps<EditorProps>(), {
  conversationId: '',
  placeholder: '输入消息…',
  disabled: false,
  replyMessage: null,
  editMessage: null,
  settings: () => createDefaultChatSettings(),
  draft: '',
  isGroupChat: false,
  groupMembers: () => [],
})

const emits = defineEmits<MessageEditorEmits>()

const inputText = ref(props.draft)
const inlineImages = shallowRef<string[]>([])
const pendingFiles = shallowRef<PendingFileAttachment[]>([])
const feedback = shallowRef('')
const mentionOpen = shallowRef(false)
const mentionQuery = shallowRef('')
const mentionActiveIndex = shallowRef(0)

const composerRef = ref<InstanceType<typeof ComposerInput>>()
const toolbarRef = ref<InstanceType<typeof EditorToolbar>>()
const imageInputRef = ref<HTMLInputElement>()
const fileInputRef = ref<HTMLInputElement>()

let feedbackTimer: number | undefined

const computedPlaceholder = computed(() => {
  if (props.editMessage) return '修改消息内容，按 Enter 保存…'
  if (props.replyMessage) {
    return `回复 ${props.replyMessage.senderInfo?.name ?? '对方'}…`
  }
  return props.isGroupChat
    ? '输入消息，输入 @ 可提及群成员…'
    : props.placeholder
})

const canSend = computed(() => {
  if (props.editMessage) {
    return Boolean(inputText.value.trim())
  }
  return (
    Boolean(inputText.value.trim()) ||
    inlineImages.value.length > 0 ||
    pendingFiles.value.length > 0
  )
})

const imageRemainingCount = computed(() =>
  Math.max(0, MAX_IMAGE_COUNT - inlineImages.value.length)
)

const mentionCandidates = computed<MentionCandidate[]>(() => {
  if (!props.isGroupChat) return []
  const keyword = mentionQuery.value.trim().toLowerCase()
  const list: MentionCandidate[] = [
    {
      id: 'all',
      name: '所有人',
      meta: `通知全部 ${props.groupMembers.length} 位成员`,
      isAll: true,
    },
    ...props.groupMembers
      .filter((member) => member.id !== 'me')
      .map((member) => ({
        id: member.id,
        name: member.name,
        avatar: member.avatar,
        meta: [member.title, member.department].filter(Boolean).join(' · '),
      })),
  ]

  if (!keyword) return list.slice(0, 8)
  return list
    .filter(
      (item) =>
        item.name.toLowerCase().includes(keyword) ||
        item.meta?.toLowerCase().includes(keyword)
    )
    .slice(0, 8)
})

const {
  isRecording,
  recordingDuration,
  cancelRecording,
  stopRecording,
  toggleRecording,
} = useMessageRecording({
  onSend: (duration) => {
    const replyMeta = buildReplyMeta()
    emits('send', {
      type: 'voice',
      content: String(duration),
      voiceTranscript: '（演示语音：语音已发送，点击可查看转文字）',
      ...replyMeta,
    })
  },
  onTyping: () => emits('typing'),
  onStopTyping: () => emits('stopTyping'),
})

onMounted(() => {
  composerRef.value?.setText(props.editMessage?.content ?? props.draft)
})

function buildReplyMeta() {
  if (!props.replyMessage) return {}
  return {
    replyTo: props.replyMessage.id,
    replyInfo: {
      senderName:
        props.replyMessage.senderId === 'me'
          ? '我'
          : props.replyMessage.senderInfo?.name,
      content: getMessageSummary(props.replyMessage),
    },
  }
}

function handleComposerChange(payload: ComposerPayload) {
  inputText.value = payload.text
  inlineImages.value = payload.images
  if (!props.editMessage) emits('draftChange', payload.text)
}

function handleSend() {
  const text = inputText.value.trim()
  if (props.editMessage) {
    if (!text) return
    emits('send', {
      type: props.editMessage.type,
      content: text,
      editId: props.editMessage.id,
    })
    closeMention()
    composerRef.value?.setText(props.draft)
    return
  }

  let replyAttached = false
  const consumeReplyMeta = () => {
    if (replyAttached) return {}
    replyAttached = true
    return buildReplyMeta()
  }

  if (text) {
    emits('send', {
      type: 'text',
      content: text,
      ...consumeReplyMeta(),
    })
  }

  if (inlineImages.value.length > 0) {
    inlineImages.value.forEach((src) => {
      emits('send', {
        type: 'image',
        content: src,
        ...consumeReplyMeta(),
      })
    })
  }

  if (pendingFiles.value.length > 0) {
    pendingFiles.value.forEach((file) => {
      emits('send', {
        type: 'file',
        content: file.name,
        fileInfo: {
          name: file.name,
          size: file.size,
          ext: file.ext,
          url: file.url,
        },
        ...consumeReplyMeta(),
      })
    })
    // 文件 URL 交由已发送消息持有供下载，此处仅清空队列不 revoke
    pendingFiles.value = []
  }

  if (text || inlineImages.value.length > 0) {
    composerRef.value?.clear()
  }
  closeMention()
  toolbarRef.value?.closePanels()
}

function handleEscape() {
  if (props.editMessage || props.replyMessage) {
    handleCancelCompose()
  }
}

function handleEditLastMessage() {
  if (props.editMessage || props.replyMessage) return
  emits('editLastMessage')
}

function handleMentionNavigate(delta: number) {
  const total = mentionCandidates.value.length
  if (!total) return
  mentionActiveIndex.value = (mentionActiveIndex.value + delta + total) % total
}

function handleMentionSelect() {
  const candidate = mentionCandidates.value[mentionActiveIndex.value]
  if (candidate) selectMention(candidate.name)
}

function updateMentionState() {
  if (!props.isGroupChat || props.editMessage) {
    closeMention()
    return
  }
  const beforeCaret = composerRef.value?.getTextBeforeCaret(24) ?? ''
  const match = /(?:^|\s)@([^\s@]{0,20})$/.exec(beforeCaret)
  if (!match) {
    closeMention()
    return
  }

  mentionQuery.value = match[1] ?? ''
  mentionActiveIndex.value = 0
  mentionOpen.value = true
}

function selectMention(name: string) {
  composerRef.value?.insertText(`@${name} `, mentionQuery.value.length + 1)
  closeMention()
}

function closeMention() {
  mentionOpen.value = false
  mentionQuery.value = ''
  mentionActiveIndex.value = 0
}

function insertMention(name: string) {
  composerRef.value?.insertText(`@${name} `)
}

function addImages(files: File[]) {
  composerRef.value?.insertImages(files)
}

function addPendingFiles(files: File[]) {
  if (!files.length) return
  const oversized = files.some((file) => file.size > MAX_FILE_SIZE)
  if (oversized) showFeedback('单个文件不能超过 50 MB')

  const valid = files.filter((file) => file.size <= MAX_FILE_SIZE)
  const available = Math.max(0, MAX_FILE_COUNT - pendingFiles.value.length)
  if (valid.length > available) {
    showFeedback(`单次最多附加 ${MAX_FILE_COUNT} 个文件`)
  }
  if (!available) return

  const added: PendingFileAttachment[] = valid
    .slice(0, available)
    .map((file) => ({
      id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      size: file.size,
      ext: extractFileExtension(file.name),
      url: URL.createObjectURL(file),
    }))

  pendingFiles.value = [...pendingFiles.value, ...added]
}

function addDroppedFiles(files: File[]) {
  if (props.editMessage || !files.length) return
  const images: File[] = []
  const others: File[] = []
  for (const file of files) {
    if (file.type.startsWith('image/')) images.push(file)
    else others.push(file)
  }
  if (images.length) addImages(images)
  if (others.length) addPendingFiles(others)
  nextTick(() => composerRef.value?.focus())
}

function removePendingFile(id: string) {
  const target = pendingFiles.value.find((item) => item.id === id)
  if (target) URL.revokeObjectURL(target.url)
  pendingFiles.value = pendingFiles.value.filter((item) => item.id !== id)
}

function clearPendingFiles() {
  pendingFiles.value.forEach((item) => URL.revokeObjectURL(item.url))
  pendingFiles.value = []
}

function handleEmojiSelect(emoji: string) {
  composerRef.value?.insertText(emoji)
}

/** 在工具栏上方弹一条短暂的提示气泡。 */
function showFeedback(text: string) {
  feedback.value = text
  if (feedbackTimer) window.clearTimeout(feedbackTimer)
  feedbackTimer = window.setTimeout(() => {
    feedback.value = ''
    feedbackTimer = undefined
  }, 1600)
}

function handleExtensionSelect(action: EditorAction) {
  if (action.preset) {
    composerRef.value?.insertBlocks(action.preset.split('\n'))
  }
  nextTick(() => composerRef.value?.focus())
}

function triggerFileInput(type: 'image' | 'file') {
  if (type === 'image') {
    imageInputRef.value?.click()
  } else {
    fileInputRef.value?.click()
  }
}

function handleImageSelect(e: Event) {
  const target = e.target as HTMLInputElement
  addImages(Array.from(target.files ?? []))
  target.value = ''
}

function handleFileSelect(e: Event) {
  const target = e.target as HTMLInputElement
  addPendingFiles(Array.from(target.files ?? []))
  target.value = ''
}

function handleCancelCompose() {
  const wasEditing = Boolean(props.editMessage)
  emits('cancelCompose')
  if (wasEditing) {
    composerRef.value?.setText(props.draft)
  }
}

watch(
  () => props.conversationId,
  () => {
    clearPendingFiles()
    cancelRecording()
    closeMention()
    toolbarRef.value?.closePanels()
    nextTick(() => composerRef.value?.setText(props.draft))
  }
)

watch(
  () => props.draft,
  (nextDraft) => {
    if (props.editMessage) return
    if (nextDraft === inputText.value) return
    composerRef.value?.setText(nextDraft)
  }
)

watch(
  () => props.editMessage,
  (message, prevMessage) => {
    if (message) {
      closeMention()
      composerRef.value?.setText(message.content)
      nextTick(() => composerRef.value?.focus())
    } else if (prevMessage) {
      composerRef.value?.setText(props.draft)
    }
  }
)

onBeforeUnmount(() => {
  if (feedbackTimer) window.clearTimeout(feedbackTimer)
  clearPendingFiles()
})

function resetInput() {
  composerRef.value?.clear()
  clearPendingFiles()
  closeMention()
}

function setDraftText(text: string) {
  composerRef.value?.setText(text)
  emits('draftChange', text)
  nextTick(() => composerRef.value?.focus())
}

defineExpose({
  focus: () => composerRef.value?.focus(),
  setReply: () => composerRef.value?.focus(),
  setEdit: (message: Message) => {
    composerRef.value?.setText(message.content)
    nextTick(() => composerRef.value?.focus())
  },
  setDraftText,
  insertMention,
  addDroppedFiles,
  clear: () => {
    resetInput()
    emits('draftChange', '')
  },
})
</script>
