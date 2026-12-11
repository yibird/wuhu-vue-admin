<template>
  <div
    class="composer-shell box-border max-h-240 min-h-44 w-full overflow-y-auto rounded-12 b-1-transparent bg-fill px-14 py-10 text-sm text-main leading-20! transition-[background-color,border-color,box-shadow] focus-within:(b-primary bg-container ring-2 ring-primary/10)"
    :class="disabled ? 'cursor-not-allowed bg-disabled' : 'cursor-text'"
    @click="handleShellClick"
  >
    <EditorContent :editor="editor" />
  </div>
</template>

<script setup lang="ts">
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import type { Editor } from '@tiptap/core'
import { ComposerImage } from './composer-image'
import { MAX_IMAGE_COUNT, MAX_IMAGE_SIZE } from './data'
import type { ComposerPayload } from './types'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 占位文案，随回复/编辑态变化
     */
    placeholder?: string
    /**
     * @desc 是否禁用输入
     * @default false
     */
    disabled?: boolean
    /**
     * @desc 未按修饰键时 Enter 是否直接发送
     * @default true
     */
    enterToSend?: boolean
    /**
     * @desc @ 提及面板是否展开，用于接管方向键与回车
     * @default false
     */
    mentionOpen?: boolean
    /**
     * @desc @ 提及候选数量
     * @default 0
     */
    mentionCount?: number
  }>(),
  {
    placeholder: '输入消息…',
    disabled: false,
    enterToSend: true,
    mentionOpen: false,
    mentionCount: 0,
  }
)

const emits = defineEmits<{
  change: [payload: ComposerPayload]
  send: []
  typing: []
  stopTyping: []
  feedback: [message: string]
  caretChange: []
  escape: []
  editLastMessage: []
  mentionNavigate: [delta: number]
  mentionSelect: []
  mentionClose: []
}>()

const editor = useEditor({
  content: '',
  editable: !props.disabled,
  extensions: [
    // 聊天输入框只需要纯文本与换行，关掉全部富文本能力，避免粘贴或输入规则带出格式
    StarterKit.configure({
      blockquote: false,
      bold: false,
      bulletList: false,
      code: false,
      codeBlock: false,
      dropcursor: false,
      gapcursor: false,
      heading: false,
      horizontalRule: false,
      italic: false,
      link: false,
      listItem: false,
      listKeymap: false,
      orderedList: false,
      strike: false,
      trailingNode: false,
      underline: false,
    }),
    Placeholder.configure({
      placeholder: () => props.placeholder,
    }),
    ComposerImage,
  ],
  editorProps: {
    attributes: {
      class: 'composer-content',
      role: 'textbox',
      'aria-label': '输入消息',
      'aria-multiline': 'true',
    },
    handleKeyDown: (_view, event) => handleKeyDown(event),
    handlePaste: (_view, event) => handlePaste(event),
    handleDrop: (_view, event) => handleDrop(event),
  },
  onUpdate: ({ editor: instance }) => emitChange(instance),
  onSelectionUpdate: () => emits('caretChange'),
  onFocus: () => emits('typing'),
  onBlur: () => {
    emits('stopTyping')
    emits('caretChange')
  },
})

/**
 * 将文档拆成纯文本与内联图片列表，图片按文档顺序返回
 */
function readDocument(current: Editor): ComposerPayload {
  const images: string[] = []
  const lines: string[] = []

  current.state.doc.forEach((block) => {
    let line = ''
    block.forEach((child) => {
      if (child.type.name === 'composerImage') {
        images.push(String(child.attrs.src ?? ''))
        return
      }
      if (child.type.name === 'hardBreak') {
        line += '\n'
        return
      }
      if (child.isText) line += child.text ?? ''
    })
    lines.push(line)
  })

  return { text: lines.join('\n'), images }
}

function emitChange(current: Editor) {
  emits('change', readDocument(current))
}

function toParagraph(line: string) {
  return {
    type: 'paragraph',
    content: line ? [{ type: 'text', text: line }] : [],
  }
}

function countImages(current: Editor): number {
  let count = 0
  current.state.doc.descendants((node) => {
    if (node.type.name === 'composerImage') count += 1
    return true
  })
  return count
}

function isEmpty(current: Editor): boolean {
  const { text, images } = readDocument(current)
  return !text.trim() && images.length === 0
}

function collectImageFiles(data: DataTransfer | null): File[] {
  if (!data) return []
  const files: File[] = []
  for (const item of Array.from(data.items)) {
    if (item.kind !== 'file' || !item.type.startsWith('image/')) continue
    const file = item.getAsFile()
    if (file) files.push(file)
  }
  return files
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener(
      'load',
      () => {
        if (typeof reader.result === 'string') resolve(reader.result)
        else reject(new Error('图片内容为空'))
      },
      { once: true }
    )
    reader.addEventListener(
      'error',
      () => reject(reader.error ?? new Error('图片读取失败')),
      { once: true }
    )
    reader.readAsDataURL(file)
  })
}

function insertImages(files: File[]) {
  const current = editor.value
  if (!current) return

  const imageFiles = files.filter((file) => file.type.startsWith('image/'))
  if (!imageFiles.length) return

  const validFiles = imageFiles.filter((file) => file.size <= MAX_IMAGE_SIZE)
  if (validFiles.length < imageFiles.length) {
    emits('feedback', `单张图片不能超过 ${MAX_IMAGE_SIZE / 1024 / 1024} MB`)
  }

  const availableCount = Math.max(0, MAX_IMAGE_COUNT - countImages(current))
  if (validFiles.length > availableCount) {
    emits(
      'feedback',
      `最多添加 ${MAX_IMAGE_COUNT} 张图片，已忽略 ${validFiles.length - availableCount} 张`
    )
  }

  const acceptedFiles = validFiles.slice(0, availableCount)
  if (!acceptedFiles.length) return

  Promise.all(acceptedFiles.map(readAsDataUrl))
    .then((sources) => {
      const nodes = sources.map((src) => ({
        type: 'composerImage',
        attrs: { src },
      }))
      editor.value?.chain().focus().insertContent(nodes).run()
    })
    .catch(() => emits('feedback', '图片读取失败，请重试'))
}

function insertPlainText(text: string) {
  const current = editor.value
  if (!current) return
  const lines = text.split(/\r?\n/)
  if (lines.length === 1) {
    current.chain().focus().insertContent({ type: 'text', text }).run()
    return
  }
  current
    .chain()
    .focus()
    .insertContent(lines.map((line) => toParagraph(line)))
    .run()
}

function insertText(text: string, replaceBefore = 0) {
  const current = editor.value
  if (!current) return
  const { from, to } = current.state.selection
  const start = Math.max(0, from - replaceBefore)
  current
    .chain()
    .focus()
    .deleteRange({ from: start, to })
    .insertContent({ type: 'text', text })
    .run()
}

function insertBlocks(lines: string[]) {
  const current = editor.value
  if (!current) return
  const blocks = lines.map((line) => toParagraph(line))
  if (isEmpty(current)) {
    current.commands.setContent({ type: 'doc', content: blocks })
    return
  }
  current.chain().focus('end').insertContent(blocks).run()
}

function setText(text: string) {
  const current = editor.value
  if (!current) return
  if (!text) {
    current.commands.setContent('')
    return
  }
  current.commands.setContent({
    type: 'doc',
    content: text.split(/\r?\n/).map((line) => toParagraph(line)),
  })
}

function clear() {
  editor.value?.commands.clearContent(true)
}

function focus() {
  editor.value?.commands.focus('end')
}

function getTextBeforeCaret(maxLength = 30): string {
  const current = editor.value
  if (!current) return ''
  const { from } = current.state.selection
  return current.state.doc.textBetween(
    Math.max(0, from - maxLength),
    from,
    '\n',
    '\0'
  )
}

function handleKeyDown(event: KeyboardEvent): boolean {
  if (event.isComposing || event.keyCode === 229) return false

  if (props.mentionOpen && props.mentionCount > 0) {
    if (event.key === 'ArrowDown') {
      emits('mentionNavigate', 1)
      return true
    }
    if (event.key === 'ArrowUp') {
      emits('mentionNavigate', -1)
      return true
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      emits('mentionSelect')
      return true
    }
    if (event.key === 'Escape') {
      emits('mentionClose')
      return true
    }
  }

  if (event.key === 'Escape') {
    emits('escape')
    return true
  }

  if (event.key === 'ArrowUp' && editor.value && isEmpty(editor.value)) {
    emits('editLastMessage')
    return true
  }

  if (event.key === 'Enter') {
    const isModifierSend = event.ctrlKey || event.metaKey
    if (isModifierSend || (!event.shiftKey && props.enterToSend)) {
      event.preventDefault()
      emits('send')
      return true
    }
  }

  return false
}

function handlePaste(event: ClipboardEvent): boolean {
  const images = collectImageFiles(event.clipboardData)
  if (images.length > 0) {
    event.preventDefault()
    event.stopPropagation()
    insertImages(images)
    return true
  }

  // 聊天输入框统一按纯文本粘贴，避免把外部样式与结构带进来
  const text = event.clipboardData?.getData('text/plain')
  if (!text) return false
  event.preventDefault()
  insertPlainText(text)
  return true
}

function handleDrop(event: DragEvent): boolean {
  const images = collectImageFiles(event.dataTransfer)
  if (!images.length) return false
  // 阻止冒泡，避免外层消息区的拖拽兜底逻辑重复插入同一批图片
  event.preventDefault()
  event.stopPropagation()
  insertImages(images)
  return true
}

function handleShellClick(event: MouseEvent) {
  if (props.disabled) return
  // 点在图片等节点视图上时保留节点选中态，避免把光标挪到末尾导致选中态丢失
  const target = event.target as HTMLElement | null
  if (target?.closest('[data-node-view-wrapper]')) return
  focus()
}

watch(
  () => props.disabled,
  (disabled) => {
    editor.value?.setEditable(!disabled)
  }
)

// 占位文案由函数返回，需要一次空事务触发装饰重建
watch(
  () => props.placeholder,
  () => {
    const current = editor.value
    if (!current) return
    current.view.dispatch(current.state.tr.setMeta('addToHistory', false))
  }
)

defineExpose({
  focus,
  clear,
  setText,
  insertText,
  insertBlocks,
  insertImages,
  getTextBeforeCaret,
  getText: () => (editor.value ? readDocument(editor.value).text : ''),
  getImages: () => (editor.value ? readDocument(editor.value).images : []),
})
</script>

<style scoped>
.composer-shell :deep(.composer-content) {
  min-height: 22px;
  outline: none;
}

.composer-shell :deep(.composer-content p) {
  margin: 0;
}

.composer-shell :deep(.composer-content p.is-editor-empty:first-child::before) {
  float: left;
  height: 0;
  color: rgb(var(--w-text-placeholder));
  pointer-events: none;
  content: attr(data-placeholder);
}
</style>
