<template>
  <div v-if="files.length > 0" class="mb-10 flex flex-wrap items-center gap-8">
    <div
      v-for="file in files"
      :key="file.id"
      class="group flex max-w-220 items-center gap-8 rounded-8 b-1-muted bg-secondary/75 py-6 pl-9 pr-6"
    >
      <span
        class="size-28 shrink-0 flex-center rounded-6 bg-primary/10 text-primary"
      >
        <Icon name="i-lucide:file-text" :size="15" />
      </span>
      <div class="min-w-0 flex-1">
        <div class="truncate text-xs text-main font-500" :title="file.name">
          {{ file.name }}
        </div>
        <div class="text-11px text-placeholder">
          {{ formatFileSize(file.size) || '文件附件' }}
        </div>
      </div>
      <button
        type="button"
        class="button size-20 shrink-0 rounded-full text-secondary transition-colors hover:(bg-hover text-error)"
        :aria-label="`移除文件 ${file.name}`"
        @click="emits('remove', file.id)"
      >
        <Icon name="i-lucide:x" :size="12" />
      </button>
    </div>

    <button
      type="button"
      class="button h-42 gap-4 rounded-8 b-dashed-1-regular bg-secondary/60 px-10 text-xs text-secondary transition-colors hover:(border-primary bg-primary/8 text-primary)"
      title="继续添加文件"
      @click="emits('add')"
    >
      <Icon name="i-lucide:plus" :size="14" />
      <span>添加文件</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { formatFileSize } from '../../../../model/message'
import type { PendingFileAttachment } from '../types'

defineProps<{
  /**
   * @desc 待发送的文件附件列表
   */
  files: PendingFileAttachment[]
}>()

const emits = defineEmits<{
  add: []
  remove: [id: string]
}>()
</script>
