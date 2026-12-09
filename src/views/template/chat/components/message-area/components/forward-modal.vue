<template>
  <a-modal
    v-model:open="open"
    :title="modalTitle"
    :width="520"
    :destroy-on-hidden="true"
    centered
    ok-text="确认转发"
    cancel-text="取消"
    :ok-button-props="{ disabled: selectedIds.length === 0 }"
    @ok="handleConfirm"
  >
    <div class="space-y-12 pt-4">
      <div
        class="rounded-8 b-1-muted bg-secondary/60 p-10 text-xs text-secondary"
      >
        <div class="mb-4 flex items-center justify-between text-main font-500">
          <span>
            {{
              mode === 'merged'
                ? `合并转发（共 ${messages.length} 条记录）`
                : `逐条转发（共 ${messages.length} 条消息）`
            }}
          </span>
          <a-segmented
            v-if="messages.length > 1"
            v-model:value="localMode"
            size="small"
            :options="modeOptions"
          />
        </div>
        <div class="space-y-2">
          <div v-for="item in previewMessages" :key="item.id" class="truncate">
            {{
              item.senderId === 'me' ? '我' : item.senderInfo?.name || '对方'
            }}：{{ getMessageSummary(item) }}
          </div>
          <div v-if="messages.length > 3" class="text-placeholder">
            等共 {{ messages.length }} 条消息…
          </div>
        </div>
      </div>

      <a-input
        v-model:value="keyword"
        allow-clear
        placeholder="搜索目标会话或群聊…"
      >
        <template #prefix>
          <Icon name="i-lucide:search" :size="14" class="text-secondary" />
        </template>
      </a-input>

      <div class="max-h-240 space-y-4 overflow-y-auto pr-2">
        <button
          v-for="conv in filteredConversations"
          :key="conv.id"
          type="button"
          class="button w-full justify-start gap-10 rounded-8 px-10 py-8 text-left transition-colors"
          :class="
            selectedIdSet.has(conv.id)
              ? 'bg-primary/10 text-primary'
              : 'hover:bg-hover text-main'
          "
          @click="toggleConversation(conv.id)"
        >
          <span
            class="size-18 shrink-0 flex-center rounded-full border-1 transition-colors"
            :class="
              selectedIdSet.has(conv.id)
                ? 'border-primary bg-primary text-white'
                : 'border-regular bg-container'
            "
          >
            <Icon
              v-if="selectedIdSet.has(conv.id)"
              name="i-lucide:check"
              :size="11"
            />
          </span>
          <a-avatar :src="conv.avatar" :size="32" round class="shrink-0" />
          <span class="min-w-0 flex-1">
            <span class="flex items-center gap-6">
              <span class="truncate text-sm font-500">{{ conv.title }}</span>
              <span
                v-if="conv.type === 'group'"
                class="rounded-4 bg-secondary px-5 py-1 text-10px text-secondary"
              >
                群聊
              </span>
            </span>
            <span class="block truncate text-xs text-placeholder">
              {{ conv.lastMessage || '暂无消息' }}
            </span>
          </span>
        </button>

        <div
          v-if="filteredConversations.length === 0"
          class="py-30 text-center text-xs text-secondary"
        >
          没有匹配的会话
        </div>
      </div>

      <a-input
        v-model:value="note"
        :maxlength="200"
        placeholder="给对方留言（可选）"
      />
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { getMessageSummary } from '../../../model/message'
import type {
  Conversation,
  ForwardMessagesPayload,
  ForwardMode,
  Message,
} from '../../types'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 可选的目标会话列表
     */
    conversations: Conversation[]
    /**
     * @desc 待转发的消息列表
     */
    messages: Message[]
    /**
     * @desc 初始转发模式
     * @default 'single'
     */
    mode?: ForwardMode
  }>(),
  {
    mode: 'single',
  }
)

const emits = defineEmits<{
  confirm: [payload: ForwardMessagesPayload]
}>()

const open = defineModel<boolean>('open', { default: false })
const keyword = shallowRef('')
const note = shallowRef('')
const selectedIds = shallowRef<string[]>([])
const localMode = shallowRef<ForwardMode>(props.mode)

const modeOptions = [
  { label: '逐条', value: 'single' },
  { label: '合并', value: 'merged' },
]

const modalTitle = computed(() =>
  selectedIds.value.length > 0
    ? `转发消息（已选 ${selectedIds.value.length} 个会话）`
    : '转发消息'
)

const selectedIdSet = computed(() => new Set(selectedIds.value))
const previewMessages = computed(() => props.messages.slice(0, 3))

const filteredConversations = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  const activeList = props.conversations.filter((conv) => !conv.archived)
  if (!query) return activeList
  return activeList.filter((conv) => conv.title.toLowerCase().includes(query))
})

watch(open, (isOpen) => {
  if (!isOpen) return
  keyword.value = ''
  note.value = ''
  selectedIds.value = []
  localMode.value = props.mode
})

function toggleConversation(id: string) {
  selectedIds.value = selectedIdSet.value.has(id)
    ? selectedIds.value.filter((item) => item !== id)
    : [...selectedIds.value, id]
}

function handleConfirm() {
  if (!selectedIds.value.length || !props.messages.length) return
  emits('confirm', {
    targetConversationIds: selectedIds.value,
    messages: props.messages,
    mode: props.messages.length > 1 ? localMode.value : 'single',
    note: note.value.trim() || undefined,
  })
  open.value = false
}
</script>
