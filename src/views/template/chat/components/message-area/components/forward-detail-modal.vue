<template>
  <a-modal
    v-model:open="open"
    :title="message?.forwardInfo?.title || '聊天记录'"
    :footer="null"
    :width="520"
    :destroy-on-hidden="true"
    centered
  >
    <div class="max-h-[62vh] space-y-10 overflow-y-auto pt-6 pr-4">
      <div
        v-for="(record, index) in records"
        :key="index"
        class="rounded-8 b-1-muted bg-secondary/55 px-12 py-10"
      >
        <div class="mb-4 flex items-center justify-between gap-8 text-xs">
          <span class="text-main font-500">{{ record.senderName }}</span>
          <span class="text-placeholder tabular-nums">{{
            record.timestamp
          }}</span>
        </div>
        <div
          class="whitespace-pre-wrap break-words text-sm text-regular leading-relaxed"
        >
          {{ record.content }}
        </div>
      </div>

      <div
        v-if="records.length === 0"
        class="py-36 text-center text-xs text-secondary"
      >
        暂无聊天记录内容
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import type { Message } from '../../types'

const props = defineProps<{
  /**
   * @desc 合并转发消息实体
   */
  message: Message | null
}>()

const open = defineModel<boolean>('open', { default: false })
const records = computed(() => props.message?.forwardInfo?.records ?? [])
</script>
