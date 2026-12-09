<template>
  <div
    class="box-border px-15 pt-12 pb-10 [container-type:inline-size] max-[575px]:p-12"
  >
    <ImageAttachmentList
      :images="imageList"
      :remaining-count="imageRemainingCount"
      @add="triggerFileInput('image')"
      @remove="removeImage"
    />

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
      class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-end gap-10 max-[575px]:grid-cols-[1fr_auto] max-[575px]:items-center"
    >
      <EditorToolbar
        ref="toolbarRef"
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

        <textarea
          ref="textarea"
          v-model="inputText"
          aria-label="输入消息"
          autocomplete="off"
          class="box-border block max-h-120 min-h-38 w-full resize-none overflow-y-auto rounded-12 b-1-secondary bg-container px-12 py-8 text-sm text-main leading-20px outline-none transition-[border-color,box-shadow] placeholder:text-placeholder focus:(border-primary ring-2 ring-primary/10) disabled:(cursor-not-allowed bg-secondary text-disabled)"
          :placeholder="computedPlaceholder"
          :disabled="disabled"
          name="chat-message"
          rows="1"
          @input="handleTextInput"
          @click="updateMentionState"
          @keyup="updateMentionState"
          @keydown="handleKeydown"
          @paste="handlePaste"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </div>

      <div
        class="min-w-0 shrink-0 flex items-center justify-end gap-6 max-[575px]:order-3"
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

    <div
      class="mt-6 hidden items-center justify-between text-11px text-placeholder sm:flex"
    >
      <span>
        {{
          isGroupChat
            ? '支持粘贴截图、拖拽文件，输入 @ 提及成员'
            : '支持粘贴截图、拖拽文件发送，空输入按 ↑ 编辑上一条'
        }}
      </span>
      <div class="flex items-center gap-10">
        <span
          v-if="inputText.length >= 300"
          class="tabular-nums"
          :class="inputText.length > 1000 ? 'text-warning' : ''"
        >
          {{ inputText.length }} 字
        </span>
        <span>
          {{
            settings.enterToSend
              ? 'Enter 发送 · Shift+Enter 换行'
              : 'Ctrl+Enter 发送 · Enter 换行'
          }}
        </span>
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
import { useTextareaAutosize } from '@vueuse/core'
import { Icon } from '@/components/icon'
import { createDefaultChatSettings } from '../../settings/constants'
import { extractFileExtension, getMessageSummary } from '../../../model/message'
import {
  ComposeTip,
  EditorToolbar,
  FileAttachmentList,
  ImageAttachmentList,
  MentionPopover,
  RecordingBar,
} from './components'
import type { MentionCandidate } from './components/mention-popover.vue'
import {
  MAX_IMAGE_COUNT,
  MAX_IMAGE_SIZE,
  useImageAttachments,
  useMessageRecording,
} from './hooks'
import type { Message, MessageEditorEmits } from '../../types'
import type { EditorAction, EditorProps, PendingFileAttachment } from './types'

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
const pendingFiles = shallowRef<PendingFileAttachment[]>([])
const feedback = shallowRef('')
const mentionOpen = shallowRef(false)
const mentionQuery = shallowRef('')
const mentionStart = shallowRef(-1)
const mentionActiveIndex = shallowRef(0)

const textareaRef = useTemplateRef<HTMLTextAreaElement>('textarea')
const toolbarRef = ref<InstanceType<typeof EditorToolbar>>()
const imageInputRef = ref<HTMLInputElement>()
const fileInputRef = ref<HTMLInputElement>()

let feedbackTimer: number | undefined
let syncingExternalDraft = false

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
    imageList.value.length > 0 ||
    pendingFiles.value.length > 0
  )
})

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

const maxImageSizeMB = MAX_IMAGE_SIZE / 1024 / 1024

const { imageList, imageRemainingCount, addImages, clearImages, removeImage } =
  useImageAttachments({
    onExceed: (count) =>
      showFeedback(`最多添加 ${MAX_IMAGE_COUNT} 张图片，已忽略 ${count} 张`),
    onOversize: () => showFeedback(`单张图片不能超过 ${maxImageSizeMB} MB`),
    onError: () => showFeedback('图片读取失败，请重试'),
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

useTextareaAutosize({
  element: textareaRef,
  input: inputText,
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
    inputText.value = props.draft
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
    inputText.value = ''
    emits('draftChange', '')
  }

  if (imageList.value.length > 0) {
    imageList.value.forEach((img) => {
      emits('send', {
        type: 'image',
        content: img,
        ...consumeReplyMeta(),
      })
    })
    clearImages()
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

  closeMention()
  toolbarRef.value?.closePanels()
}

function handleKeydown(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return

  if (mentionOpen.value && mentionCandidates.value.length > 0) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      mentionActiveIndex.value =
        (mentionActiveIndex.value + 1) % mentionCandidates.value.length
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      mentionActiveIndex.value =
        (mentionActiveIndex.value - 1 + mentionCandidates.value.length) %
        mentionCandidates.value.length
      return
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      const candidate = mentionCandidates.value[mentionActiveIndex.value]
      if (candidate) selectMention(candidate.name)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      closeMention()
      return
    }
  }

  if (event.key === 'Escape') {
    if (props.editMessage || props.replyMessage) {
      event.preventDefault()
      handleCancelCompose()
    }
    return
  }

  if (
    event.key === 'ArrowUp' &&
    !inputText.value &&
    !props.editMessage &&
    !props.replyMessage
  ) {
    event.preventDefault()
    emits('editLastMessage')
    return
  }

  if (event.key === 'Enter') {
    const isModifierSend = event.ctrlKey || event.metaKey
    if (isModifierSend) {
      event.preventDefault()
      handleSend()
      return
    }
    if (!event.shiftKey && props.settings.enterToSend) {
      event.preventDefault()
      handleSend()
    }
  }
}

function handleTextInput() {
  if (!props.editMessage && !syncingExternalDraft) {
    emits('draftChange', inputText.value)
  }
  updateMentionState()
}

function updateMentionState() {
  if (!props.isGroupChat || props.editMessage) {
    closeMention()
    return
  }
  const textarea = textareaRef.value
  if (!textarea) return
  const caret = textarea.selectionStart ?? inputText.value.length
  const beforeCaret = inputText.value.slice(0, caret)
  const match = /(?:^|\s)@([^\s@]{0,20})$/.exec(beforeCaret)
  if (!match) {
    closeMention()
    return
  }

  const query = match[1] ?? ''
  mentionStart.value = caret - query.length - 1
  mentionQuery.value = query
  mentionActiveIndex.value = 0
  mentionOpen.value = true
}

function selectMention(name: string) {
  const textarea = textareaRef.value
  const caret = textarea?.selectionStart ?? inputText.value.length
  const start = mentionStart.value >= 0 ? mentionStart.value : caret
  const insertion = `@${name} `
  inputText.value =
    inputText.value.slice(0, start) + insertion + inputText.value.slice(caret)

  if (!props.editMessage) emits('draftChange', inputText.value)
  closeMention()

  nextTick(() => {
    const el = textareaRef.value
    if (!el) return
    const nextCaret = start + insertion.length
    el.focus()
    el.setSelectionRange(nextCaret, nextCaret)
  })
}

function closeMention() {
  mentionOpen.value = false
  mentionQuery.value = ''
  mentionStart.value = -1
  mentionActiveIndex.value = 0
}

function insertMention(name: string) {
  const textarea = textareaRef.value
  const start = textarea?.selectionStart ?? inputText.value.length
  const end = textarea?.selectionEnd ?? inputText.value.length
  const prefix =
    start > 0 && !/\s$/.test(inputText.value.slice(0, start)) ? ' ' : ''
  const insertion = `${prefix}@${name} `
  inputText.value =
    inputText.value.slice(0, start) + insertion + inputText.value.slice(end)
  if (!props.editMessage) emits('draftChange', inputText.value)

  nextTick(() => {
    const el = textareaRef.value
    if (!el) return
    const caret = start + insertion.length
    el.focus()
    el.setSelectionRange(caret, caret)
  })
}

function handlePaste(event: ClipboardEvent) {
  if (props.editMessage) return
  const items = Array.from(event.clipboardData?.items ?? [])
  const pastedImages: File[] = []
  for (const item of items) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) pastedImages.push(file)
    }
  }
  if (pastedImages.length > 0) {
    event.preventDefault()
    addImages(pastedImages)
    showFeedback(
      pastedImages.length > 1
        ? `已粘贴 ${pastedImages.length} 张图片`
        : '已粘贴图片'
    )
  }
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
  nextTick(() => textareaRef.value?.focus())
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
  const textarea = textareaRef.value
  const start = textarea?.selectionStart ?? inputText.value.length
  const end = textarea?.selectionEnd ?? inputText.value.length

  inputText.value =
    inputText.value.slice(0, start) + emoji + inputText.value.slice(end)
  if (!props.editMessage) emits('draftChange', inputText.value)

  nextTick(() => {
    const element = textareaRef.value
    if (!element) return

    const caret = start + emoji.length
    element.focus()
    element.setSelectionRange(caret, caret)
  })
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
    inputText.value = inputText.value
      ? `${inputText.value}\n${action.preset}`
      : action.preset
    if (!props.editMessage) emits('draftChange', inputText.value)
  }
  nextTick(() => textareaRef.value?.focus())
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
    syncingExternalDraft = true
    inputText.value = props.draft
    syncingExternalDraft = false
  }
}

function handleFocus() {
  emits('typing')
}

function handleBlur() {
  emits('stopTyping')
  closeMention()
}

watch(
  () => props.conversationId,
  () => {
    clearImages()
    clearPendingFiles()
    cancelRecording()
    closeMention()
    toolbarRef.value?.closePanels()
  }
)

watch(
  () => props.draft,
  (nextDraft) => {
    if (props.editMessage) return
    if (nextDraft === inputText.value) return
    syncingExternalDraft = true
    inputText.value = nextDraft
    syncingExternalDraft = false
  }
)

watch(
  () => props.editMessage,
  (message, prevMessage) => {
    if (message) {
      closeMention()
      inputText.value = message.content
      nextTick(() => textareaRef.value?.focus())
    } else if (prevMessage) {
      syncingExternalDraft = true
      inputText.value = props.draft
      syncingExternalDraft = false
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (feedbackTimer) window.clearTimeout(feedbackTimer)
  clearPendingFiles()
})

function resetInput() {
  inputText.value = ''
  clearImages()
  clearPendingFiles()
  closeMention()
}

function setDraftText(text: string) {
  inputText.value = text
  emits('draftChange', text)
  nextTick(() => {
    const el = textareaRef.value
    if (!el) return
    el.focus()
    el.setSelectionRange(text.length, text.length)
  })
}

defineExpose({
  focus: () => textareaRef.value?.focus(),
  setReply: () => textareaRef.value?.focus(),
  setEdit: (message: Message) => {
    inputText.value = message.content
    nextTick(() => textareaRef.value?.focus())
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
