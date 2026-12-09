<template>
  <button
    type="button"
    class="block w-260 max-w-full rounded-8 border-0 bg-transparent p-2 text-left cursor-pointer focus-visible:(outline-2 outline-primary outline-offset-2)"
    @click.stop="$emit('open')"
  >
    <div
      class="flex items-center gap-6 text-sm font-600"
      :class="isMine ? 'text-white' : 'text-main'"
    >
      <Icon name="i-lucide:messages-square" :size="15" class="shrink-0" />
      <span class="truncate">{{ title }}</span>
    </div>

    <div
      class="mt-8 space-y-4 text-xs leading-18px"
      :class="isMine ? 'text-white/80' : 'text-secondary'"
    >
      <div
        v-for="(record, index) in previewRecords"
        :key="index"
        class="truncate"
      >
        <span class="font-500">{{ record.senderName }}：</span>
        <span>{{ record.content }}</span>
      </div>
    </div>

    <div
      class="mt-8 flex items-center justify-between pt-6 text-11px"
      :class="
        isMine
          ? 'border-t border-white/20 text-white/75'
          : 'b-t-1-muted text-placeholder'
      "
    >
      <span>聊天记录 · 共 {{ totalCount }} 条</span>
      <Icon name="i-lucide:chevron-right" :size="13" />
    </div>
  </button>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import type { MessageForwardInfo } from '../../../types'

interface Props {
  /**
   * @desc 兜底标题文案
   */
  content: string
  /**
   * @desc 合并转发详情
   */
  forwardInfo?: MessageForwardInfo
  /**
   * @desc 是否为当前用户发送
   * @default false
   */
  isMine?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  forwardInfo: undefined,
  isMine: false,
})

defineEmits<{
  /**
   * @desc 点击查看完整合并聊天记录
   */
  open: []
}>()

const title = computed(
  () => props.forwardInfo?.title || props.content || '聊天记录'
)
const totalCount = computed(() => props.forwardInfo?.records.length ?? 0)
const previewRecords = computed(
  () => props.forwardInfo?.records.slice(0, 3) ?? []
)
</script>
