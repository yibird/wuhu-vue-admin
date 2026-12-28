<template>
  <TiptapEditor
    ref="tiptapRef"
    data-testid="rich-editor"
    :value="safeValue"
    :placeholder="props.placeholder"
    :disabled="props.disabled"
    :min-height="props.minHeight"
    :max-height="props.maxHeight"
    :tools="resolvedTools"
    :image-max-size="imageMaxSizeMb"
    :image-upload="imageUpload"
    @update:value="handleUpdateValue"
    @image-upload-error="handleImageUploadError"
    @image-upload-success="handleImageUploadSuccess"
  />
</template>

<script setup lang="ts">
import {
  DEFAULT_TIPTAP_TOOLS,
  TiptapEditor,
  type TiptapEditorExpose,
  type TiptapEditorToolId,
} from '@wuhu-vue-ui/tiptap-editor'
import { sanitizeEditorHtml } from './sanitize'
import type { EditorEmits, EditorExpose, EditorProps } from './types'

const SELECT_TOOL_IDS = new Set<TiptapEditorToolId>(['block', 'font', 'size'])

const props = withDefaults(defineProps<EditorProps>(), {
  placeholder: '请输入内容...',
  minHeight: 420,
  maxHeight: 'none',
  disabled: false,
  showSelectControls: true,
  tools: undefined,
  maxImageSize: 2 * 1024 * 1024,
  uploadImage: undefined,
})

const emits = defineEmits<EditorEmits>()
const model = defineModel<string>({ default: '' })

const tiptapRef = useTemplateRef<TiptapEditorExpose>('tiptapRef')
let lastEmittedHtml: string | null = null

const safeValue = computed(() =>
  model.value === lastEmittedHtml
    ? model.value
    : sanitizeEditorHtml(model.value)
)

const resolvedTools = computed<readonly TiptapEditorToolId[] | undefined>(
  () => {
    const base = props.tools
    if (props.showSelectControls) return base
    return (base ?? DEFAULT_TIPTAP_TOOLS).filter(
      (id) => !SELECT_TOOL_IDS.has(id)
    )
  }
)

const imageMaxSizeMb = computed(() =>
  props.maxImageSize > 0 ? props.maxImageSize / (1024 * 1024) : 0
)

const imageUpload = computed(() =>
  props.uploadImage ? (file: File) => props.uploadImage!(file) : undefined
)

function handleUpdateValue(html: string) {
  lastEmittedHtml = html
  if (html !== model.value) {
    model.value = html
  }
}

function handleImageUploadError(error: Error, file: File) {
  emits('imageUploadError', error, file)
}

function handleImageUploadSuccess(url: string, file: File) {
  emits('imageUploadSuccess', url, file)
}

function focus() {
  tiptapRef.value?.focus()
}

function clear() {
  lastEmittedHtml = ''
  model.value = ''
  tiptapRef.value?.clearContent(false)
}

function getHTML() {
  return tiptapRef.value?.getHTML() ?? model.value
}

function getText() {
  return tiptapRef.value?.editor?.state.doc.textContent ?? ''
}

function setHTML(value: string) {
  const nextValue = sanitizeEditorHtml(value)
  lastEmittedHtml = nextValue
  model.value = nextValue
  tiptapRef.value?.setContent(nextValue, false)
}

function insertHTML(value: string) {
  const nextValue = sanitizeEditorHtml(value)
  const currentEditor = tiptapRef.value?.editor
  if (!currentEditor) {
    const merged = `${model.value}${nextValue}`
    lastEmittedHtml = merged
    model.value = merged
    return
  }
  currentEditor.chain().focus().insertContent(nextValue).run()
}

defineExpose<EditorExpose>({
  focus,
  clear,
  getHTML,
  getText,
  setHTML,
  insertHTML,
})
</script>
