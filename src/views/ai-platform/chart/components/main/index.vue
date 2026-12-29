<template>
  <main
    class="agent-main min-h-0 min-w-0 flex-1 grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-container"
  >
    <header
      class="h-52 min-w-0 flex items-center justify-between gap-10 border-0 b-b-1-muted px-20 max-md:px-14"
    >
      <a-popover
        v-model:open="chatInfoOpen"
        :arrow="false"
        placement="bottomLeft"
        :trigger="['click']"
        :styles="headerPopoverStyles"
      >
        <button
          type="button"
          class="h-36 max-w-[min(520px,70vw)] min-w-0 inline-flex items-center justify-center gap-6 rounded-9 border-0 bg-transparent px-10 text-14px text-main font-600 cursor-pointer transition-colors hover:bg-hover"
        >
          <span class="truncate">{{ currentTitle }}</span>
          <Icon name="i-lucide:chevron-down" :size="15" class="text-muted" />
        </button>
        <template #content>
          <div class="w-280 p-10">
            <div class="text-sm text-main font-700">{{ currentTitle }}</div>
            <p class="mb-0 mt-6 text-xs text-secondary leading-20">
              {{ currentDescription }}
            </p>
            <div class="mt-10 flex flex-wrap items-center gap-6">
              <span
                class="rounded-full bg-muted px-8 py-3 text-11px text-secondary"
              >
                {{ statusLabel }}
              </span>
              <span
                class="rounded-full bg-primary/10 px-8 py-3 text-11px text-primary"
              >
                {{ model?.name ?? '默认模型' }}
              </span>
            </div>
          </div>
        </template>
      </a-popover>

      <div class="shrink-0 flex items-center gap-6">
        <button
          type="button"
          class="h-34 inline-flex items-center justify-center gap-6 rounded-8 b-1-muted bg-transparent px-11 text-13px text-regular cursor-pointer transition-colors hover:(bg-hover text-main) max-md:(w-34 px-0) max-md:text-[0]"
          @click="emits('copy-share')"
        >
          <Icon name="i-lucide:share" :size="15" />
          分享
        </button>

        <a-popover
          v-model:open="actionOpen"
          :arrow="false"
          placement="bottomRight"
          :trigger="['click']"
          :styles="headerPopoverStyles"
        >
          <button
            type="button"
            data-agent-actions-trigger
            class="size-34 inline-flex items-center justify-center rounded-8 border-0 bg-transparent text-secondary cursor-pointer transition-colors hover:(bg-hover text-main)"
            title="更多操作"
          >
            <Icon name="i-lucide:ellipsis" :size="17" />
          </button>
          <template #content>
            <div class="w-172 p-6">
              <button
                v-for="action in headerActions"
                :key="action.key"
                type="button"
                :data-agent-header-action="action.key"
                class="h-34 w-full flex items-center gap-8 rounded-7 border-0 bg-transparent px-8 text-left text-13px text-regular cursor-pointer transition-colors hover:(bg-hover text-main) disabled:(cursor-not-allowed text-disabled)"
                :class="action.danger ? 'hover:(bg-error/10 text-error)' : ''"
                :disabled="action.disabled"
                @click="handleHeaderAction(action.key)"
              >
                <Icon :name="action.icon" :size="15" />
                <span>{{ action.label }}</span>
              </button>
            </div>
          </template>
        </a-popover>
      </div>
    </header>

    <div class="agent-message-panel relative min-h-0 min-w-0 overflow-hidden">
      <div
        ref="messagePanelRef"
        class="box-border h-full w-full min-h-0 min-w-0 overflow-x-hidden overflow-y-auto px-36 pt-28 max-xl:px-24 max-md:(px-14 pt-20)"
        :style="messagePanelStyle"
      >
        <div
          v-if="messages.length === 0"
          class="mx-auto flex min-h-full max-w-780 flex-col items-center justify-center py-24"
        >
          <div class="max-w-620 text-center">
            <span
              class="size-50 inline-flex items-center justify-center rounded-14 bg-[rgb(var(--w-text-main))] text-[rgb(var(--w-bg-container))] shadow-sm"
            >
              <Icon name="i-lucide:sparkles" :size="24" />
            </span>
            <h1
              class="mb-0 mt-16 text-26px text-main font-650 leading-34px max-md:(text-22px leading-30px)"
            >
              今天想让 Agent 帮你做什么？
            </h1>
            <p class="mx-auto mb-0 mt-8 text-14px text-secondary leading-22px">
              支持深度思考追踪、工具调度与生成式交互看板，选择下方场景或直接提问。
            </p>
          </div>

          <div
            class="mt-28 w-full grid grid-cols-2 gap-10 max-sm:grid-cols-1"
            aria-label="任务模板"
          >
            <button
              v-for="suggestion in suggestions"
              :key="suggestion.id"
              type="button"
              class="min-w-0 flex items-start gap-11 rounded-13 b-1-muted bg-container p-14 text-left text-regular cursor-pointer transition-[background-color,border-color,transform] duration-150 hover:(-translate-y-1 border-primary/40 bg-hover/60)"
              @click="sendSuggestion(suggestion.prompt)"
            >
              <span
                class="mt-1 size-32 shrink-0 inline-flex items-center justify-center rounded-9 bg-primary/10 text-primary"
              >
                <Icon :name="suggestion.icon" :size="16" />
              </span>
              <span class="min-w-0">
                <strong class="block truncate text-13px text-main font-600">
                  {{ suggestion.title }}
                </strong>
                <small
                  class="mt-3 block truncate text-12px text-secondary leading-18px"
                >
                  {{ suggestion.desc }}
                </small>
              </span>
            </button>
          </div>
        </div>

        <div v-else class="agent-message-list mx-auto grid max-w-880 gap-28">
          <div
            v-for="item in messages"
            :key="item.id"
            :data-agent-message-id="item.id"
            class="agent-message-anchor min-w-0 p-4 -m-4"
          >
            <MessageItem
              :item="item"
              :is-latest-assistant="item.id === latestAssistantId"
              :is-running="isRunning"
              @ask="emits('ask', $event)"
              @continue="emits('continue-generation')"
              @copy-code="emits('copy-code', $event)"
              @copy="emits('copy-message', $event)"
              @delete="emits('delete-message', $event)"
              @edit="handleEditMessage"
              @feedback="emits('feedback-message', $event.id, $event.feedback)"
              @regenerate="emits('regenerate', $event)"
              @share="emits('share-message', $event)"
            />
          </div>
        </div>
      </div>

      <Transition name="fade">
        <MessageMiniMap
          v-if="miniMapItems.length > 0"
          :messages="miniMapItems"
          :container="miniMapContainer"
          :style="miniMapStyle"
          @select="handleMiniMapSelect"
        />
      </Transition>

      <section
        ref="composerRef"
        class="pointer-events-none box-border absolute inset-x-0 bottom-0 z-12 mx-auto min-w-0 w-full max-w-952 px-36 pb-24 pt-6 max-xl:px-24 max-md:px-14 max-sm:(px-10 pb-14)"
      >
        <Queue
          v-if="queuedTasks.length > 0"
          class="pointer-events-auto"
          :items="queuedTasks"
          :is-running="isRunning"
          @clear="emits('clear-queue')"
          @delete="emits('delete-queue-item', $event)"
          @edit="(id, text) => emits('edit-queue-item', id, text)"
          @reorder="emits('reorder-queue', $event)"
          @run-all="emits('run-queue')"
          @run-item="emits('run-queue-item', $event)"
        />

        <div
          class="composer-box pointer-events-auto box-border min-w-0 w-full rounded-16 bg-[rgb(var(--w-bg-container)/88%)] p-12 backdrop-blur-md transition-[border-color,box-shadow] duration-150"
        >
          <div v-if="attachments.length" class="mb-8 flex flex-wrap gap-6">
            <button
              v-for="attachment in attachments"
              :key="attachment.id"
              type="button"
              class="max-w-220 inline-flex items-center gap-6 rounded-6 b-1-secondary bg-container px-9 py-5 text-xs text-regular cursor-pointer transition-colors hover:bg-hover"
              :aria-label="`移除附件：${attachment.name}`"
              :title="attachment.name"
              @click="emits('remove-attachment', attachment.id)"
            >
              <Icon name="i-lucide:file" :size="14" />
              <span class="truncate">{{ attachment.name }}</span>
              <Icon name="i-lucide:x" :size="13" />
            </button>
          </div>

          <div
            v-if="suggestions.length && messages.length > 0"
            class="mb-8 flex gap-6 overflow-x-auto pb-2"
          >
            <button
              v-for="suggestion in suggestions"
              :key="suggestion.id"
              type="button"
              class="shrink-0 inline-flex items-center gap-5 rounded-6 b-1-muted bg-[rgb(var(--w-bg-secondary)/60%)] px-10 py-4 text-12px text-secondary cursor-pointer transition-colors hover:(border-primary/45 bg-primary/8 text-primary)"
              @click="sendSuggestion(suggestion.prompt)"
            >
              <Icon :name="suggestion.icon" :size="13" />
              {{ suggestion.title }}
            </button>
          </div>

          <Editor
            ref="editorRef"
            v-model="prompt"
            @add-files="emits('add-attachments', $event)"
            @submit="handleSend"
          />

          <div
            class="mt-8 min-w-0 flex items-center justify-between gap-8 max-md:items-stretch max-sm:flex-col"
          >
            <div
              class="min-w-0 flex flex-wrap items-center gap-6 max-sm:w-full"
            >
              <Attachment @select="emits('add-attachments', $event)" />
              <Model
                :model="model"
                :models="models"
                :disabled="isRunning"
                @select="emits('select-model', $event)"
              />
              <Tool
                :tools="tools"
                :disabled="isRunning"
                @toggle="emits('toggle-tool', $event.key, $event.enabled)"
              />
            </div>
            <div
              class="min-w-0 flex flex-wrap items-center gap-6 max-sm:(w-full justify-end)"
            >
              <Issue :prompt="prompt" @optimize="handleOptimizePrompt" />
              <button
                v-if="isRunning && hasPrompt"
                type="button"
                class="size-36 inline-flex items-center justify-center rounded-full border-0 bg-primary text-white cursor-pointer transition-opacity hover:opacity-90"
                title="加入发送队列，当前回复完成后自动发送"
                aria-label="加入发送队列"
                @click="handleSend"
              >
                <Icon name="i-lucide:arrow-up" :size="20" />
              </button>
              <Send
                :disabled="!canSend"
                :loading="isRunning"
                @send="handleSend"
                @stop="emits('stop')"
              />
            </div>
          </div>
        </div>
      </section>
    </div>

    <a-modal
      v-model:open="editModalOpen"
      title="编辑消息"
      ok-text="保存"
      cancel-text="取消"
      :ok-button-props="{ disabled: !editingContent.trim() }"
      @ok="saveEditingMessage"
    >
      <a-textarea
        v-model:value="editingContent"
        :auto-size="{ minRows: 4, maxRows: 8 }"
        placeholder="请输入消息内容"
      />
    </a-modal>
  </main>
</template>

<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'
import { defineAsyncComponent } from 'vue'
import Editor from './editor.vue'
import Model from './model.vue'
import Tool from './tool.vue'
import Issue from './issue.vue'
import Attachment from './attachment.vue'
import MessageItem from './message-item.vue'
import { MessageMiniMap, useAgentMessageMiniMap } from './message-mini-map'
import Send from './send.vue'
import type { AgentMessage, MainEmits, MainProps } from '../types'

const Queue = defineAsyncComponent(() => import('./queue.vue'))

const props = withDefaults(defineProps<MainProps>(), {
  attachments: () => [],
  messages: () => [],
  models: () => [],
  queuedTasks: () => [],
  tools: () => [],
})

const emits = defineEmits<MainEmits>()

const prompt = shallowRef('')
const chatInfoOpen = shallowRef(false)
const actionOpen = shallowRef(false)
const headerPopoverStyles = {
  container: {
    padding: 0,
    borderRadius: '8px',
    overflow: 'hidden',
  },
}
const editingMessageId = shallowRef('')
const editingContent = shallowRef('')
const editModalOpen = shallowRef(false)
const editorRef = useTemplateRef<{ focus: () => void }>('editorRef')
const composerRef = useTemplateRef<HTMLElement>('composerRef')
const messagePanelRef = useTemplateRef<HTMLElement>('messagePanelRef')
const composerHeight = shallowRef(168)

useResizeObserver(composerRef, (entries) => {
  const entry = entries[0]
  if (!entry) return
  const nextHeight =
    entry.borderBoxSize?.[0]?.blockSize ??
    entry.target.getBoundingClientRect().height
  composerHeight.value = Math.ceil(nextHeight)
})

const messagePanelStyle = computed(() => {
  const bottomSpace = `${composerHeight.value + 16}px`
  return {
    paddingBottom: bottomSpace,
    scrollPaddingBottom: bottomSpace,
  }
})

const miniMapStyle = computed(() => ({
  bottom: `${composerHeight.value}px`,
}))
const {
  container: miniMapContainer,
  items: miniMapItems,
  handleSelect: handleMiniMapSelect,
} = useAgentMessageMiniMap({
  messages: () => props.messages,
  container: messagePanelRef,
})
let scrollFrame = 0

const currentTitle = computed(() => props.chat?.title ?? '新的 Agent 会话')
const currentDescription = computed(() => {
  return (
    props.chat?.description ??
    '选择模型、开启能力，然后输入你希望 Agent 完成的任务。'
  )
})
const statusLabel = computed(() => {
  const status = props.chat?.status ?? 'ready'
  return status === 'running' ? '运行中' : status === 'paused' ? '暂停' : '待命'
})
const isRunning = computed(() => props.chat?.status === 'running')
const hasPrompt = computed(() => prompt.value.trim().length > 0)
const canSend = computed(() => hasPrompt.value && !isRunning.value)
const suggestions = computed(() => props.presets ?? [])

const latestAssistantId = computed(() => {
  for (let i = props.messages.length - 1; i >= 0; i -= 1) {
    if (props.messages[i].role === 'assistant') {
      return props.messages[i].id
    }
  }
  return ''
})

const canContinue = computed(() => {
  const lastMessage = props.messages.at(-1)
  return !isRunning.value && lastMessage?.role === 'assistant'
})
const headerActions = computed(() => [
  {
    key: 'continue' as const,
    label: '继续生成',
    icon: 'i-lucide:corner-down-right',
    disabled: !canContinue.value,
  },
  {
    key: 'clear' as const,
    label: '清空消息',
    icon: 'i-lucide:trash-2',
    danger: true,
    disabled: props.messages.length === 0,
  },
])

watch(
  () => [
    props.chat?.id,
    props.messages.length,
    props.messages.at(-1)?.id,
    props.messages.at(-1)?.status,
    props.messages.at(-1)?.content.length,
  ],
  ([chatId, msgCount], previous) => {
    const isChatSwitch = chatId !== previous?.[0]
    const isNewMessage = msgCount !== previous?.[1]
    nextTick(() => {
      window.cancelAnimationFrame(scrollFrame)
      scrollFrame = window.requestAnimationFrame(() => {
        const target = messagePanelRef.value
        if (!target) return

        const distanceToBottom =
          target.scrollHeight - target.scrollTop - target.clientHeight
        if (!isChatSwitch && !isNewMessage && distanceToBottom > 180) {
          return
        }

        target.scrollTo({
          top: isChatSwitch ? 0 : target.scrollHeight,
          behavior: isChatSwitch ? 'auto' : 'smooth',
        })
      })
    })
  },
  { flush: 'post' }
)

watch(
  () => props.chat?.id,
  () => {
    prompt.value = ''
    if (!props.messages.length) {
      nextTick(() => editorRef.value?.focus())
    }
  }
)

onBeforeUnmount(() => {
  window.cancelAnimationFrame(scrollFrame)
})

function sendSuggestion(value: string) {
  emits('send', value)
}

function handleOptimizePrompt(value: string) {
  const source = value.trim()
  prompt.value = source
    ? `请以专业 Agent 的方式处理以下任务，并输出可视化看板、核心结论与可执行清单：${source}`
    : '请帮我分析近 6 周的核心业务增长数据，并输出交互式趋势看板与优化清单。'
  emits('optimize-prompt', prompt.value)
}

function handleSend() {
  if (!hasPrompt.value) return

  emits('send', prompt.value)
  prompt.value = ''
}

function handleHeaderAction(key: 'clear' | 'continue') {
  actionOpen.value = false
  if (key === 'clear') {
    emits('clear-messages')
    return
  }

  emits('continue-generation')
}

function handleEditMessage(message: AgentMessage) {
  editingMessageId.value = message.id
  editingContent.value = message.content
  editModalOpen.value = true
}

function saveEditingMessage() {
  const nextContent = editingContent.value.trim()
  if (!editingMessageId.value || !nextContent) return

  emits('edit-message', editingMessageId.value, nextContent)
  editModalOpen.value = false
  editingMessageId.value = ''
  editingContent.value = ''
}
</script>

<style scoped>
.agent-main {
  background-image: radial-gradient(
    720px 320px at 50% 0%,
    rgb(var(--w-color-primary) / 5%),
    transparent 70%
  );
  background-repeat: no-repeat;
}

.agent-message-list {
  padding-right: 44px;
}

.agent-message-anchor {
  border-radius: 14px;
  transition:
    background-color 300ms var(--w-motion-ease),
    box-shadow 300ms var(--w-motion-ease);
}

.agent-message-anchor.is-minimap-target {
  background: rgb(var(--w-color-primary) / 6%);
  box-shadow: 0 0 0 1px rgb(var(--w-color-primary) / 20%);
}

.composer-box {
  border: 1px solid rgb(var(--w-border-secondary) / 85%);
  box-shadow:
    0 6px 24px rgb(0 0 0 / 6%),
    0 1px 2px rgb(0 0 0 / 4%);
}

.composer-box:focus-within {
  border-color: rgb(var(--w-color-primary) / 48%);
  box-shadow:
    0 8px 28px rgb(var(--w-color-primary) / 8%),
    0 0 0 3px rgb(var(--w-color-primary) / 10%);
}

@media (width <= 900px) {
  .agent-message-list {
    padding-right: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .agent-message-anchor {
    transition-duration: 1ms;
  }
}
</style>
