<template>
  <div
    v-if="activeMessage"
    class="mb-10 rounded-8 border-l-2 border-primary bg-primary/8 px-10 py-8"
  >
    <div class="flex items-center justify-between gap-10">
      <div class="min-w-0 flex-1">
        <div class="mb-2 flex items-center gap-6 text-xs text-primary font-500">
          <Icon
            :name="editMessage ? 'i-lucide:pencil' : 'i-lucide:reply'"
            :size="12"
          />
          <span>{{ tipTitle }}</span>
          <span class="text-11px text-placeholder font-400">Esc 取消</span>
        </div>
        <div class="truncate text-xs text-secondary">
          {{ previewSummary }}
        </div>
      </div>
      <button
        type="button"
        class="button size-24 shrink-0 rounded-5 text-secondary hover:(bg-hover text-main)"
        aria-label="取消回复或编辑"
        @click="emits('cancel')"
      >
        <Icon name="i-lucide:x" :size="14" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { getMessageSummary } from '../../../../model/message'
import type { ComposeTipProps } from '../types'

const props = withDefaults(defineProps<ComposeTipProps>(), {
  editMessage: null,
  replyMessage: null,
})

const emits = defineEmits<{
  cancel: []
}>()

const activeMessage = computed(() => props.editMessage ?? props.replyMessage)

const tipTitle = computed(() =>
  props.editMessage
    ? '正在编辑消息'
    : `回复 ${props.replyMessage?.senderInfo?.name ?? '对方'}`
)

const previewSummary = computed(() =>
  activeMessage.value ? getMessageSummary(activeMessage.value) : ''
)
</script>
