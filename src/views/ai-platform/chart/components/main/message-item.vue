<template>
  <article
    data-testid="agent-message"
    class="group mx-auto w-full max-w-880 min-w-0"
  >
    <!-- 用户消息 -->
    <div v-if="isUser" class="flex flex-col items-end">
      <div
        class="max-w-[min(82%,640px)] rounded-20 rounded-tr-6 bg-primary px-16 py-11 text-15px text-white leading-25px shadow-sm"
      >
        <p class="m-0 whitespace-pre-wrap break-words">
          {{ item.content }}
        </p>
      </div>

      <div
        v-if="item.attachments?.length"
        class="mt-8 flex flex-wrap justify-end gap-6"
      >
        <span
          v-for="attachment in item.attachments"
          :key="attachment.id"
          class="inline-flex max-w-220 items-center gap-6 rounded-full bg-muted px-9 py-4 text-xs text-secondary"
          :aria-label="`附件：${attachment.name}`"
        >
          <Icon name="i-lucide:paperclip" :size="12" />
          <span class="truncate">{{ attachment.name }}</span>
        </span>
      </div>

      <div class="mt-5 flex items-center justify-end gap-8">
        <span class="text-11px text-muted tabular-nums">{{
          item.createTime
        }}</span>
        <div
          v-if="actions.length"
          class="flex items-center gap-3 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100"
        >
          <button
            v-for="action in actions"
            :key="action.key"
            type="button"
            class="size-26 inline-flex items-center justify-center rounded-7 border-0 bg-transparent text-muted cursor-pointer transition-colors hover:(bg-hover text-main) focus-visible:(ring-1 ring-primary/40 outline-none)"
            :class="action.danger ? 'hover:(bg-error/10 text-error)' : ''"
            :title="action.label"
            @click="handleAction(action.key)"
          >
            <Icon :name="getActionIcon(action)" :size="13" />
          </button>
        </div>
      </div>
    </div>

    <!-- Agent 智能回复 -->
    <div v-else class="flex items-start gap-12 max-md:gap-10">
      <div
        class="agent-avatar mt-2 size-30 shrink-0 inline-flex items-center justify-center rounded-10 bg-[rgb(var(--w-text-main))] text-[rgb(var(--w-bg-container))] shadow-xs max-md:size-26"
        :class="{ 'is-thinking': isThinking }"
      >
        <Icon
          :name="isThinking ? 'i-lucide:loader-circle' : 'i-lucide:sparkles'"
          :class="{ 'animate-spin': isThinking }"
          :size="15"
        />
      </div>

      <div class="min-w-0 flex-1 flex flex-col gap-10">
        <!-- 模型与状态头部 -->
        <div class="flex flex-wrap items-center gap-8 text-12px">
          <span class="text-13px text-main font-600">
            {{ item.model || 'Wuhu Agent' }}
          </span>
          <span
            v-if="isThinking"
            class="inline-flex items-center gap-5 rounded-full bg-primary/10 px-8 py-2 text-11px text-primary font-500"
          >
            <span class="size-6 rounded-full bg-primary animate-pulse" />
            思考与生成中
          </span>
          <span
            v-else-if="item.regenerated"
            class="rounded-full bg-muted px-7 py-2 text-11px text-secondary"
          >
            已重新生成
          </span>
          <span class="text-11px text-muted tabular-nums">{{
            item.createTime
          }}</span>
        </div>

        <!-- 思考过程与工具调用追踪面板 -->
        <div
          v-if="hasTrace"
          class="trace-card overflow-hidden rounded-12 bg-[rgb(var(--w-bg-secondary)/55%)]"
        >
          <button
            type="button"
            class="w-full flex items-center justify-between gap-8 border-0 bg-transparent px-12 py-8 text-left cursor-pointer transition-colors hover:bg-hover/60"
            :aria-expanded="traceExpanded"
            @click="traceExpanded = !traceExpanded"
          >
            <span class="min-w-0 flex items-center gap-7">
              <Icon
                :name="
                  isThinking ? 'i-lucide:brain-circuit' : 'i-lucide:sparkles'
                "
                :size="14"
                class="shrink-0 text-primary"
                :class="{ 'animate-pulse': isThinking }"
              />
              <span class="truncate text-12px text-main font-500">
                {{ traceTitle }}
              </span>
              <span
                v-if="item.thinking?.duration && !isThinking"
                class="shrink-0 rounded-full bg-container px-6 py-1 text-10px text-secondary tabular-nums"
              >
                {{ item.thinking.duration }}
              </span>
            </span>
            <Icon
              name="i-lucide:chevron-down"
              :size="14"
              class="shrink-0 text-muted transition-transform duration-150"
              :class="{ 'rotate-180': traceExpanded }"
            />
          </button>

          <div
            v-if="traceExpanded"
            class="border-0 b-t-1-muted px-12 pb-11 pt-9 flex flex-col gap-9"
          >
            <!-- 工具调用步骤 -->
            <div v-if="toolCallsToShow.length" class="flex flex-wrap gap-6">
              <div
                v-for="tool in toolCallsToShow"
                :key="tool.id"
                class="inline-flex items-center gap-6 rounded-6 bg-container px-9 py-5 text-11px"
                :class="
                  tool.status === 'running'
                    ? 'border-1 border-primary/45 border-solid text-primary'
                    : 'b-1-regular text-secondary'
                "
              >
                <Icon
                  :name="
                    tool.status === 'running'
                      ? 'i-lucide:loader-circle'
                      : tool.icon
                  "
                  :size="12"
                  :class="
                    tool.status === 'running'
                      ? 'animate-spin text-primary'
                      : 'text-primary'
                  "
                />
                <span class="text-main font-500">{{ tool.label }}</span>
                <span v-if="tool.detail" class="text-muted">{{
                  tool.detail
                }}</span>
                <span
                  v-if="tool.duration"
                  class="text-10px text-muted tabular-nums"
                >
                  {{ tool.duration }}
                </span>
                <Icon
                  v-if="tool.status === 'done'"
                  name="i-lucide:check"
                  :size="11"
                  class="text-success"
                />
              </div>
            </div>

            <!-- 推理步骤链 -->
            <ol
              v-if="item.thinking?.steps.length"
              class="m-0 flex flex-col gap-5 border-0 border-l-2 border-primary/25 border-solid pl-11 list-none"
            >
              <li
                v-for="(step, stepIdx) in item.thinking.steps"
                :key="stepIdx"
                class="text-12px text-secondary leading-19px"
              >
                {{ step }}
              </li>
            </ol>
          </div>
        </div>

        <!-- 正文内容、代码块与生成式 UI -->
        <div
          v-if="hasVisibleContent"
          class="agent-prose min-w-0 flex flex-col gap-12 text-15px text-main leading-26px"
        >
          <template
            v-for="(segment, segIndex) in parsedSegments"
            :key="`${segment.type}-${segIndex}`"
          >
            <!-- 结构化 Markdown 段落 -->
            <div
              v-if="segment.type === 'text'"
              class="flex flex-col gap-8 min-w-0"
            >
              <template
                v-for="(block, blockIdx) in segment.blocks"
                :key="blockIdx"
              >
                <h2
                  v-if="block.type === 'h2'"
                  class="m-0 mt-4 text-17px text-main font-650 leading-24px tracking-tight"
                >
                  <template
                    v-for="(tok, tokIdx) in parseInlineTokens(block.text)"
                    :key="tokIdx"
                  >
                    <strong v-if="tok.kind === 'bold'" class="font-650">{{
                      tok.value
                    }}</strong>
                    <code v-else-if="tok.kind === 'code'" class="inline-code">{{
                      tok.value
                    }}</code>
                    <span v-else>{{ tok.value }}</span>
                  </template>
                </h2>

                <h3
                  v-else-if="block.type === 'h3'"
                  class="m-0 mt-2 text-15px text-main font-600 leading-22px"
                >
                  <template
                    v-for="(tok, tokIdx) in parseInlineTokens(block.text)"
                    :key="tokIdx"
                  >
                    <strong v-if="tok.kind === 'bold'" class="font-650">{{
                      tok.value
                    }}</strong>
                    <code v-else-if="tok.kind === 'code'" class="inline-code">{{
                      tok.value
                    }}</code>
                    <span v-else>{{ tok.value }}</span>
                  </template>
                </h3>

                <blockquote
                  v-else-if="block.type === 'quote'"
                  class="m-0 rounded-r-10 border-0 border-l-3 border-primary border-solid bg-primary/6 px-12 py-8 text-14px text-regular leading-22px"
                >
                  <template
                    v-for="(tok, tokIdx) in parseInlineTokens(block.text)"
                    :key="tokIdx"
                  >
                    <strong
                      v-if="tok.kind === 'bold'"
                      class="text-main font-600"
                    >
                      {{ tok.value }}
                    </strong>
                    <code v-else-if="tok.kind === 'code'" class="inline-code">{{
                      tok.value
                    }}</code>
                    <span v-else>{{ tok.value }}</span>
                  </template>
                </blockquote>

                <ul
                  v-else-if="block.type === 'ul'"
                  class="m-0 flex flex-col gap-5 pl-0 list-none"
                >
                  <li
                    v-for="(li, liIdx) in block.items"
                    :key="liIdx"
                    class="flex items-start gap-9 text-14px text-regular leading-23px"
                  >
                    <span
                      class="mt-9 size-5 shrink-0 rounded-full bg-primary/70"
                    />
                    <span class="min-w-0 flex-1">
                      <template
                        v-for="(tok, tokIdx) in parseInlineTokens(li)"
                        :key="tokIdx"
                      >
                        <strong
                          v-if="tok.kind === 'bold'"
                          class="text-main font-600"
                        >
                          {{ tok.value }}
                        </strong>
                        <code
                          v-else-if="tok.kind === 'code'"
                          class="inline-code"
                          >{{ tok.value }}</code
                        >
                        <span v-else>{{ tok.value }}</span>
                      </template>
                    </span>
                  </li>
                </ul>

                <ol
                  v-else-if="block.type === 'ol'"
                  class="m-0 flex flex-col gap-6 pl-0 list-none"
                >
                  <li
                    v-for="(li, liIdx) in block.items"
                    :key="liIdx"
                    class="flex items-start gap-9 text-14px text-regular leading-23px"
                  >
                    <span
                      class="mt-3 size-18 shrink-0 inline-flex items-center justify-center rounded-full bg-primary/10 text-11px text-primary font-600 tabular-nums"
                    >
                      {{ liIdx + 1 }}
                    </span>
                    <span class="min-w-0 flex-1">
                      <template
                        v-for="(tok, tokIdx) in parseInlineTokens(li)"
                        :key="tokIdx"
                      >
                        <strong
                          v-if="tok.kind === 'bold'"
                          class="text-main font-600"
                        >
                          {{ tok.value }}
                        </strong>
                        <code
                          v-else-if="tok.kind === 'code'"
                          class="inline-code"
                          >{{ tok.value }}</code
                        >
                        <span v-else>{{ tok.value }}</span>
                      </template>
                    </span>
                  </li>
                </ol>

                <hr
                  v-else-if="block.type === 'hr'"
                  class="my-2 border-0 b-t-1-muted"
                />

                <p
                  v-else-if="block.type === 'p'"
                  class="m-0 text-15px text-main leading-26px break-words"
                >
                  <template
                    v-for="(tok, tokIdx) in parseInlineTokens(block.text)"
                    :key="tokIdx"
                  >
                    <strong v-if="tok.kind === 'bold'" class="font-600">{{
                      tok.value
                    }}</strong>
                    <code v-else-if="tok.kind === 'code'" class="inline-code">{{
                      tok.value
                    }}</code>
                    <span v-else>{{ tok.value }}</span>
                  </template>
                  <span
                    v-if="
                      isThinking &&
                      segIndex === parsedSegments.length - 1 &&
                      blockIdx === segment.blocks.length - 1
                    "
                    class="streaming-caret ml-2 inline-block h-15 w-2 align-middle bg-primary"
                  />
                </p>
              </template>
            </div>

            <!-- 生成式交互 UI -->
            <GeneratedView
              v-else-if="segment.type === 'view'"
              :raw="segment.content"
              :pending="segment.pending"
              @ask="emits('ask', $event)"
            />

            <!-- 代码块 -->
            <div
              v-else
              class="code-card overflow-hidden rounded-12 bg-[rgb(15_23_42)]"
            >
              <div
                class="flex items-center justify-between gap-8 border-0 border-b-1 border-white/10 border-solid bg-white/5 px-12 py-7 text-12px text-white/70"
              >
                <span class="truncate font-mono">{{
                  segment.lang || 'code'
                }}</span>
                <button
                  type="button"
                  aria-label="复制代码"
                  class="h-24 inline-flex items-center gap-4 rounded-6 border-0 bg-transparent px-8 text-xs text-white/75 cursor-pointer transition-colors hover:(bg-white/10 text-white)"
                  @click="handleCopyCodeBlock(segIndex, segment.content)"
                >
                  <Icon
                    :name="
                      copiedCodeIndex === segIndex
                        ? 'i-lucide:check'
                        : 'i-lucide:copy'
                    "
                    :size="13"
                  />
                  {{ copiedCodeIndex === segIndex ? '已复制' : '复制' }}
                </button>
              </div>
              <pre
                class="m-0 max-h-360 overflow-auto p-14 text-12.5px text-white/92 font-mono leading-21px"
              ><code>{{ segment.content }}</code></pre>
            </div>
          </template>
        </div>

        <!-- 思考占位脉冲条（正文尚未到达时） -->
        <div v-else-if="isThinking" class="flex items-center gap-8 py-4">
          <span class="thinking-dot size-7 rounded-full bg-primary/75" />
          <span class="thinking-dot size-7 rounded-full bg-primary/55" />
          <span class="thinking-dot size-7 rounded-full bg-primary/35" />
          <span class="text-13px text-secondary"
            >正在组织分析结论与交互视图...</span
          >
        </div>

        <!-- 底部操作栏 -->
        <div
          v-if="actions.length"
          class="flex flex-wrap items-center gap-4 pt-2 transition-opacity duration-150"
          :class="
            isLatestAssistant
              ? 'opacity-100'
              : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'
          "
        >
          <button
            v-for="action in actions"
            :key="action.key"
            type="button"
            class="h-28 inline-flex items-center justify-center gap-5 rounded-7 border-0 bg-transparent px-7 text-12px text-muted cursor-pointer transition-colors hover:(bg-hover text-main) focus-visible:(ring-1 ring-primary/40 outline-none)"
            :class="[
              action.danger ? 'hover:(bg-error/10 text-error)' : '',
              action.active ? 'bg-primary/10 text-primary' : '',
            ]"
            :title="action.label"
            @click="handleAction(action.key)"
          >
            <Icon :name="getActionIcon(action)" :size="14" />
            <span v-if="action.showLabel">{{ action.label }}</span>
          </button>
        </div>

        <!-- 智能追问建议 -->
        <div
          v-if="isLatestAssistant && !isThinking && item.followUps?.length"
          class="flex flex-wrap items-center gap-6 pt-2"
        >
          <button
            v-for="followUp in item.followUps"
            :key="followUp"
            type="button"
            class="inline-flex items-center gap-6 rounded-full b-1-muted bg-container px-11 py-5 text-12px text-regular cursor-pointer transition-colors hover:(border-primary/45 bg-primary/6 text-primary)"
            @click="emits('ask', followUp)"
          >
            <Icon
              name="i-lucide:corner-down-right"
              :size="12"
              class="text-muted"
            />
            <span>{{ followUp }}</span>
          </button>
        </div>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { parseMessageContent } from '../../json-render/parse-stream'
import type {
  AgentMessage,
  AgentMessageFeedback,
  AgentToolCall,
} from '../types'

/** 生成式 UI 依赖 catalog 与 arktype,按需加载避免进入首屏包 */
const GeneratedView = defineAsyncComponent(() => import('./generated-view.vue'))

const props = withDefaults(
  defineProps<{
    item: AgentMessage
    isLatestAssistant?: boolean
    isRunning?: boolean
  }>(),
  {
    isLatestAssistant: false,
    isRunning: false,
  }
)

const emits = defineEmits<{
  (e: 'ask', prompt: string): void
  (e: 'continue'): void
  (e: 'copy', message: AgentMessage): void
  (e: 'copy-code', code: string): void
  (e: 'delete', message: AgentMessage): void
  (e: 'edit', message: AgentMessage): void
  (e: 'feedback', payload: { id: string; feedback: AgentMessageFeedback }): void
  (e: 'regenerate', message: AgentMessage): void
  (e: 'share', message: AgentMessage): void
}>()

const isUser = computed(() => props.item.role === 'user')
const isThinking = computed(() => props.item.status === 'thinking')
const parsedSegments = computed(() =>
  parseMessageContent(props.item.content).map((segment) => {
    if (segment.type === 'text') {
      return {
        type: 'text' as const,
        content: segment.content,
        blocks: parseMarkdownBlocks(segment.content),
      }
    }
    if (segment.type === 'view') {
      return {
        type: 'view' as const,
        content: segment.content,
        pending: segment.pending,
      }
    }
    return {
      type: 'code' as const,
      content: segment.content,
      lang: segment.lang,
    }
  })
)
const hasVisibleContent = computed(() => props.item.content.trim().length > 0)

const traceExpanded = shallowRef(props.item.status === 'thinking')
const copiedMessage = shallowRef(false)
const copiedCodeIndex = shallowRef<number | null>(null)
let copyTimer = 0
let codeCopyTimer = 0

watch(isThinking, (thinking) => {
  if (thinking) {
    traceExpanded.value = true
  } else {
    traceExpanded.value = false
  }
})

const toolCallsToShow = computed<AgentToolCall[]>(() => {
  if (props.item.toolCalls?.length) return props.item.toolCalls
  if (!props.item.tools?.length) return []
  return props.item.tools.map((label, idx) => ({
    id: `tool-${idx}`,
    label,
    icon: label.includes('搜索')
      ? 'i-lucide:search'
      : label.includes('代码')
        ? 'i-lucide:terminal'
        : 'i-lucide:file-text',
    status: isThinking.value ? 'running' : 'done',
  }))
})

const hasTrace = computed(
  () =>
    !isUser.value &&
    Boolean(props.item.thinking?.steps.length || toolCallsToShow.value.length)
)

const traceTitle = computed(() => {
  if (isThinking.value) {
    return props.item.thinking?.summary || '正在分析任务并调度工具...'
  }
  if (props.item.thinking?.summary) {
    return props.item.thinking.summary
  }
  return `已调用 ${toolCallsToShow.value.length} 项能力`
})

type MarkdownBlock =
  | { type: 'h2' | 'h3' | 'quote' | 'p'; text: string }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'hr' }

interface InlineToken {
  kind: 'text' | 'bold' | 'code'
  value: string
}

function parseMarkdownBlocks(raw: string): MarkdownBlock[] {
  const lines = raw.split('\n')
  const blocks: MarkdownBlock[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i].trim()
    if (!line) {
      i += 1
      continue
    }

    if (/^---+$/.test(line)) {
      blocks.push({ type: 'hr' })
      i += 1
      continue
    }

    if (line.startsWith('### ')) {
      blocks.push({ type: 'h3', text: line.slice(4).trim() })
      i += 1
      continue
    }

    if (line.startsWith('## ') || line.startsWith('# ')) {
      blocks.push({ type: 'h2', text: line.replace(/^#{1,2}\s+/, '').trim() })
      i += 1
      continue
    }

    if (line.startsWith('> ')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).trim())
        i += 1
      }
      blocks.push({ type: 'quote', text: quoteLines.join(' ') })
      continue
    }

    if (/^[-*]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''))
        i += 1
      }
      blocks.push({ type: 'ul', items })
      continue
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i += 1
      }
      blocks.push({ type: 'ol', items })
      continue
    }

    const paragraphLines: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(?:#{1,3}\s+|>\s+|[-*]\s+|\d+\.\s+|---+$)/.test(lines[i].trim())
    ) {
      paragraphLines.push(lines[i].trim())
      i += 1
    }
    blocks.push({ type: 'p', text: paragraphLines.join(' ') })
  }

  return blocks
}

function parseInlineTokens(text: string): InlineToken[] {
  const tokens: InlineToken[] = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'text', value: text.slice(lastIndex, match.index) })
    }
    const matched = match[0]
    if (matched.startsWith('**')) {
      tokens.push({ kind: 'bold', value: matched.slice(2, -2) })
    } else {
      tokens.push({ kind: 'code', value: matched.slice(1, -1) })
    }
    lastIndex = match.index + matched.length
  }

  if (lastIndex < text.length) {
    tokens.push({ kind: 'text', value: text.slice(lastIndex) })
  }

  return tokens.length ? tokens : [{ kind: 'text', value: text }]
}

type MessageActionKey =
  | 'continue'
  | 'copy'
  | 'delete'
  | 'dislike'
  | 'edit'
  | 'like'
  | 'regenerate'
  | 'share'

interface MessageAction {
  key: MessageActionKey
  label: string
  icon: string
  active?: boolean
  danger?: boolean
  showLabel?: boolean
}

const actions = computed<MessageAction[]>(() => {
  if (props.item.status === 'thinking') return []

  if (isUser.value) {
    return [
      { key: 'copy', label: '复制', icon: 'i-lucide:copy' },
      { key: 'edit', label: '编辑', icon: 'i-lucide:pencil' },
      { key: 'share', label: '分享', icon: 'i-lucide:share-2' },
      { key: 'delete', label: '删除', icon: 'i-lucide:trash-2', danger: true },
    ]
  }

  const list: MessageAction[] = [
    { key: 'copy', label: '复制', icon: 'i-lucide:copy' },
    { key: 'regenerate', label: '重新生成', icon: 'i-lucide:refresh-cw' },
  ]

  if (props.isLatestAssistant && !props.isRunning) {
    list.push({
      key: 'continue',
      label: '继续生成',
      icon: 'i-lucide:corner-down-right',
      showLabel: true,
    })
  }

  list.push(
    {
      key: 'like',
      label: '有帮助',
      icon: 'i-lucide:thumbs-up',
      active: props.item.feedback === 'like',
    },
    {
      key: 'dislike',
      label: '需改进',
      icon: 'i-lucide:thumbs-down',
      active: props.item.feedback === 'dislike',
    },
    { key: 'share', label: '分享', icon: 'i-lucide:share-2' },
    { key: 'edit', label: '编辑', icon: 'i-lucide:pencil' },
    { key: 'delete', label: '删除', icon: 'i-lucide:trash-2', danger: true }
  )

  return list
})

function getActionIcon(action: MessageAction) {
  if (action.key === 'copy' && copiedMessage.value) {
    return 'i-lucide:check'
  }
  return action.icon
}

function handleAction(action: MessageActionKey) {
  if (action === 'like' || action === 'dislike') {
    emits('feedback', { id: props.item.id, feedback: action })
    return
  }

  if (action === 'continue') {
    emits('continue')
    return
  }

  if (action === 'copy') {
    copiedMessage.value = true
    window.clearTimeout(copyTimer)
    copyTimer = window.setTimeout(() => {
      copiedMessage.value = false
    }, 1500)
  }

  const emitMap: Record<string, string> = {
    copy: 'copy',
    share: 'share',
    edit: 'edit',
    delete: 'delete',
    regenerate: 'regenerate',
  }
  emits(emitMap[action] as Parameters<typeof emits>[0], props.item)
}

function handleCopyCodeBlock(index: number, code: string) {
  emits('copy-code', code)
  copiedCodeIndex.value = index
  window.clearTimeout(codeCopyTimer)
  codeCopyTimer = window.setTimeout(() => {
    copiedCodeIndex.value = null
  }, 1500)
}

onBeforeUnmount(() => {
  window.clearTimeout(copyTimer)
  window.clearTimeout(codeCopyTimer)
})
</script>

<style scoped>
.agent-avatar.is-thinking {
  box-shadow: 0 0 0 3px rgb(var(--w-color-primary) / 20%);
}

.trace-card {
  border: 1px solid rgb(var(--w-border-muted) / 90%);
}

.code-card {
  border: 1px solid rgb(255 255 255 / 10%);
}

.inline-code {
  padding: 1px 6px;
  font-family: var(--w-font-mono, ui-monospace, SFMono-Regular, monospace);
  font-size: 0.86em;
  color: rgb(var(--w-color-primary));
  background-color: rgb(var(--w-color-primary) / 9%);
  border-radius: 5px;
}

.streaming-caret {
  animation: caret-blink 900ms steps(2) infinite;
}

.thinking-dot {
  animation: dot-bounce 1.2s ease-in-out infinite;
}

.thinking-dot:nth-child(2) {
  animation-delay: 160ms;
}

.thinking-dot:nth-child(3) {
  animation-delay: 320ms;
}

@keyframes caret-blink {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0;
  }
}

@keyframes dot-bounce {
  0%,
  80%,
  100% {
    opacity: 0.35;
    transform: scale(0.85);
  }

  40% {
    opacity: 1;
    transform: scale(1.15);
  }
}
</style>
