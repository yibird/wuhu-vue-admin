<template>
  <div
    class="w-250 max-w-full flex items-center gap-10 rounded-8 p-2 text-left"
  >
    <div
      class="size-40 shrink-0 flex-col flex-center rounded-8 font-600"
      :class="badgeClass"
    >
      <Icon :name="fileIcon" :size="18" />
    </div>

    <div class="min-w-0 flex-1">
      <div
        class="truncate text-sm font-500"
        :class="isMine ? 'text-white' : 'text-main'"
        :title="fileName"
      >
        {{ fileName }}
      </div>
      <div
        class="mt-3 flex items-center gap-6 text-11px"
        :class="isMine ? 'text-white/75' : 'text-secondary'"
      >
        <span v-if="extLabel" class="uppercase">{{ extLabel }}</span>
        <span v-if="extLabel && formattedSize">·</span>
        <span v-if="formattedSize">{{ formattedSize }}</span>
        <span v-if="!extLabel && !formattedSize">文档附件</span>
      </div>
    </div>

    <button
      type="button"
      class="button size-30 shrink-0 rounded-6 transition-colors"
      :class="
        isMine
          ? 'bg-white/15 text-white hover:bg-white/25'
          : 'bg-container text-secondary b-1-muted hover:(border-primary text-primary)'
      "
      title="下载文件"
      aria-label="下载文件"
      @click.stop="$emit('download')"
    >
      <Icon name="i-lucide:download" :size="15" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { extractFileExtension, formatFileSize } from '../../../../model/message'
import type { MessageFileInfo } from '../../../types'

interface Props {
  /**
   * @desc 文件名或路径（兼容旧字段）
   */
  content: string
  /**
   * @desc 结构化文件元数据
   */
  fileInfo?: MessageFileInfo
  /**
   * @desc 是否为当前用户发送
   * @default false
   */
  isMine?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  fileInfo: undefined,
  isMine: false,
})

defineEmits<{
  /**
   * @desc 点击下载文件
   */
  download: []
}>()

const fileName = computed(
  () => props.fileInfo?.name || props.content.split('/').at(-1) || '文件'
)

const extLabel = computed(
  () => props.fileInfo?.ext || extractFileExtension(fileName.value)
)

const formattedSize = computed(() => formatFileSize(props.fileInfo?.size))

const fileIcon = computed(() => {
  switch (extLabel.value) {
    case 'pdf':
      return 'i-lucide:file-text'
    case 'doc':
    case 'docx':
    case 'md':
    case 'txt':
      return 'i-lucide:file-type'
    case 'xls':
    case 'xlsx':
    case 'csv':
      return 'i-lucide:file-spreadsheet'
    case 'zip':
    case 'rar':
    case '7z':
    case 'tar':
    case 'gz':
      return 'i-lucide:file-archive'
    case 'ts':
    case 'tsx':
    case 'js':
    case 'jsx':
    case 'vue':
    case 'json':
      return 'i-lucide:file-code'
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'webp':
    case 'gif':
      return 'i-lucide:file-image'
    default:
      return 'i-lucide:file'
  }
})

const badgeClass = computed(() => {
  if (props.isMine) return 'bg-white/18 text-white'
  switch (extLabel.value) {
    case 'pdf':
      return 'bg-error/12 text-error'
    case 'xls':
    case 'xlsx':
    case 'csv':
      return 'bg-success/12 text-success'
    case 'zip':
    case 'rar':
    case '7z':
      return 'bg-warning/12 text-warning'
    case 'doc':
    case 'docx':
    case 'ts':
    case 'js':
    case 'vue':
      return 'bg-primary/12 text-primary'
    default:
      return 'bg-container text-secondary b-1-muted'
  }
})
</script>
