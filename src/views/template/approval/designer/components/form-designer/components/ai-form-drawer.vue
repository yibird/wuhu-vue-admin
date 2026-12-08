<template>
  <a-drawer
    v-model:open="open"
    :width="540"
    :z-index="1020"
    :closable="false"
    :classes="{ body: 'p-0! overflow-hidden!' }"
  >
    <section class="h-full min-h-0 flex flex-col overflow-hidden bg-container">
      <!-- 顶部栏 -->
      <header
        class="flex flex-none items-center justify-between gap-10 b-b-1-secondary px-16 py-12"
      >
        <div class="min-w-0 flex items-center gap-8">
          <span
            class="size-32 flex shrink-0 items-center justify-center rounded-8 bg-primary/12 text-primary"
          >
            <Icon name="i-lucide:sparkles" :size="17" />
          </span>
          <div class="min-w-0">
            <h2 class="m-0 truncate text-15px text-main font-700">
              AI 生成表单 Schema
            </h2>
            <p class="m-0 mt-2 truncate text-12px text-secondary">
              输入业务需求，自动生成字段、明细子表、校验与联动规则
            </p>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-6">
          <a-segmented v-model:value="engineMode" :options="engineOptions" />
          <a-button type="text" title="关闭" @click="open = false">
            <template #icon><Icon name="i-lucide:x" :size="16" /></template>
          </a-button>
        </div>
      </header>

      <!-- 主内容滚动区 -->
      <div
        ref="scrollEl"
        class="min-h-0 flex-1 overflow-y-auto p-14 flex flex-col gap-12"
      >
        <!-- 快捷场景提示词 -->
        <div class="rounded-9 b-1-secondary bg-fill/45 p-12">
          <div class="mb-8 flex items-center justify-between">
            <span class="text-12px text-secondary font-600">
              快捷场景灵感（点击填充）
            </span>
            <a-button
              v-if="messages.length > 1"
              type="link"
              class="px-4!"
              @click="resetConversation"
            >
              清空记录
            </a-button>
          </div>
          <div class="flex flex-wrap gap-6">
            <button
              v-for="item in suggestions"
              :key="item.id"
              type="button"
              class="inline-flex cursor-pointer items-center gap-5 rounded-full b-1-secondary bg-container px-10 py-5 text-12px text-regular transition-colors hover:(border-primary/50 bg-primary/6 text-primary)"
              @click="applySuggestion(item.prompt)"
            >
              <Icon :name="item.icon" :size="13" class="text-primary" />
              <span>{{ item.title }}</span>
            </button>
          </div>
        </div>

        <!-- 对话与生成方案流 -->
        <div v-for="msg in messages" :key="msg.id" class="flex flex-col gap-8">
          <div
            class="flex"
            :class="msg.role === 'user' ? 'justify-end' : 'justify-start'"
          >
            <div
              class="max-w-[90%] rounded-9 px-12 py-9 text-13px leading-21px"
              :class="
                msg.role === 'user'
                  ? 'bg-primary text-white'
                  : 'b-1-secondary bg-fill/65 text-regular'
              "
            >
              <p class="m-0 break-words whitespace-pre-wrap">
                {{ msg.content }}
              </p>
              <span class="mt-4 block text-11px opacity-65">
                {{ msg.createdAt }}
              </span>
            </div>
          </div>

          <!-- 结构化 Schema 预览卡 -->
          <article
            v-if="msg.result"
            class="rounded-10 b-1-primary/30 bg-container p-12 shadow-xs"
          >
            <header class="flex items-start justify-between gap-8">
              <div class="min-w-0">
                <div class="flex items-center gap-6">
                  <strong class="truncate text-14px text-main font-700">
                    {{ msg.result.title }}
                  </strong>
                  <a-tag
                    :color="
                      msg.result.engine === 'llm' ? 'processing' : 'success'
                    "
                    class="m-0!"
                  >
                    {{
                      msg.result.engine === 'llm' ? 'LLM 模型' : '本地语义引擎'
                    }}
                  </a-tag>
                </div>
                <p class="m-0 mt-4 text-12px text-secondary leading-18px">
                  {{ msg.result.summary }}
                </p>
              </div>
            </header>

            <div
              v-if="msg.result.fallbackNote"
              class="mt-8 rounded-6 bg-warning/10 px-10 py-7 text-12px text-warning"
            >
              {{ msg.result.fallbackNote }}
            </div>

            <div class="mt-8 flex flex-wrap gap-6">
              <span
                v-for="tag in msg.result.highlights"
                :key="tag"
                class="rounded-full bg-fill px-9 py-2 text-11px text-secondary"
              >
                {{ tag }}
              </span>
            </div>

            <!-- 字段结构清单 -->
            <ol class="m-0 mt-10 list-none flex flex-col gap-5 p-0">
              <li
                v-for="node in msg.result.schema.fields"
                :key="node.id"
                class="rounded-7 b-1-secondary bg-secondary/50 px-10 py-7"
              >
                <div class="flex items-center gap-6 text-13px">
                  <Icon
                    :name="getWidgetDefinition(node.type).icon"
                    :size="14"
                    class="shrink-0 text-primary"
                  />
                  <span class="min-w-0 flex-1 truncate text-main font-500">
                    <span
                      v-if="node.validation?.required"
                      class="mr-2 text-error"
                      >*</span
                    >
                    {{ node.label }}
                  </span>
                  <span
                    v-if="node.name"
                    class="shrink-0 text-11px text-muted font-mono"
                  >
                    {{ node.name }}
                  </span>
                  <span
                    class="shrink-0 rounded-4 bg-fill px-6 py-1 text-11px text-secondary"
                  >
                    {{ getWidgetDefinition(node.type).label }}
                  </span>
                </div>

                <!-- 嵌套子节点预览 -->
                <div
                  v-if="node.children?.length"
                  class="mt-5 flex flex-wrap gap-4 pl-20"
                >
                  <span
                    v-for="child in node.children"
                    :key="child.id"
                    class="rounded-4 b-1-muted bg-container px-6 py-2 text-11px text-secondary"
                  >
                    {{ child.label }}
                  </span>
                </div>
              </li>
            </ol>

            <!-- 联动规则摘要 -->
            <div
              v-if="msg.result.schema.rules?.length"
              class="mt-8 rounded-7 primary-tinted px-10 py-7 text-12px"
            >
              <strong class="block mb-3">自动配置联动规则</strong>
              <div
                v-for="rule in msg.result.schema.rules"
                :key="rule.id"
                class="leading-18px"
              >
                • {{ rule.name }}
              </div>
            </div>

            <details class="mt-8">
              <summary class="cursor-pointer text-12px text-secondary">
                查看完整 JSON Schema
              </summary>
              <pre
                class="mt-6 max-h-220 overflow-auto rounded-7 bg-fill p-8 text-11px text-regular leading-16px font-mono"
                >{{ JSON.stringify(msg.result.schema, null, 2) }}</pre>
            </details>

            <!-- 操作栏 -->
            <div
              class="mt-10 flex flex-wrap items-center justify-end gap-6 b-t-1-secondary pt-10"
            >
              <a-button @click="emits('preview-schema', msg.result.schema)">
                <template #icon
                  ><Icon name="i-lucide:eye" :size="13"
                /></template>
                预览效果
              </a-button>
              <a-button @click="emits('apply', msg.result.schema, 'append')">
                <template #icon
                  ><Icon name="i-lucide:plus" :size="13"
                /></template>
                追加到画布
              </a-button>
              <a-button
                type="primary"
                @click="emits('apply', msg.result.schema, 'replace')"
              >
                <template #icon
                  ><Icon name="i-lucide:check" :size="13"
                /></template>
                应用并替换画布
              </a-button>
            </div>
          </article>
        </div>

        <!-- 生成中状态条 -->
        <div
          v-if="generating"
          class="flex items-center justify-between gap-8 rounded-8 primary-tinted px-12 py-9 text-12px"
        >
          <div class="flex items-center gap-8 min-w-0">
            <a-spin size="small" />
            <span class="truncate">{{ progressText }}</span>
          </div>
          <a-button danger type="link" @click="abortGeneration">
            停止
          </a-button>
        </div>
      </div>

      <!-- 底部输入栏 -->
      <footer class="flex-none b-t-1-regular bg-container p-12">
        <a-textarea
          v-model:value="promptInput"
          :auto-size="{ minRows: 3, maxRows: 5 }"
          placeholder="描述表单用途、所需字段、明细表、列数布局或联动条件（如：金额 >= 5000 必填说明）…"
          @keydown.ctrl.enter.prevent="handleGenerate"
          @keydown.meta.enter.prevent="handleGenerate"
        />
        <div class="mt-8 flex items-center justify-between gap-8">
          <span class="text-12px text-muted">
            Ctrl + Enter 快速生成 · 应用后支持 Ctrl + Z 撤销
          </span>
          <a-button
            type="primary"
            :loading="generating"
            :disabled="!promptInput.trim()"
            @click="handleGenerate"
          >
            <template #icon
              ><Icon name="i-lucide:sparkles" :size="14"
            /></template>
            生成表单 Schema
          </a-button>
        </div>
      </footer>
    </section>
  </a-drawer>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, shallowRef, useTemplateRef } from 'vue'
import { message } from 'antdv-next'
import { Icon } from '@/components/icon'
import type { ApprovalFormSchema } from '@/components/approval-designer'
import { AI_FORM_SUGGESTIONS, generateFormSchemaWithAi } from '../ai-generator'
import type {
  AiFormApplyMode,
  AiFormEngineMode,
  AiFormGenerateResult,
} from '../ai-generator'
import { createFormNodeId, getWidgetDefinition } from '../registry'

interface ChatItem {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  result?: AiFormGenerateResult
}

const props = defineProps<{
  currentSchema: ApprovalFormSchema
}>()

const emits = defineEmits<{
  apply: [schema: ApprovalFormSchema, mode: AiFormApplyMode]
  'preview-schema': [schema: ApprovalFormSchema]
}>()

const open = defineModel<boolean>('open', { required: true })

const scrollEl = useTemplateRef<HTMLElement>('scrollEl')
const engineMode = shallowRef<AiFormEngineMode>('auto')
const promptInput = shallowRef('')
const generating = shallowRef(false)
const progressText = shallowRef('正在分析业务场景…')
const suggestions = AI_FORM_SUGGESTIONS

let activeAbortController: AbortController | null = null

const engineOptions = [
  { label: '智能引擎', value: 'auto' },
  { label: '本地极速', value: 'local' },
]

function formatNow() {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date())
}

function createWelcomeMessages(): ChatItem[] {
  return [
    {
      id: 'welcome',
      role: 'assistant',
      content:
        '你好！请描述你的审批表单场景（例如所需字段、是否需要明细子表、两列/三列布局、条件显示规则等），我会直接生成规范的表单 Schema 供你预览并一键应用。',
      createdAt: formatNow(),
    },
  ]
}

const messages = shallowRef<ChatItem[]>(createWelcomeMessages())

function scrollToBottom() {
  nextTick(() => {
    if (scrollEl.value) {
      scrollEl.value.scrollTop = scrollEl.value.scrollHeight
    }
  })
}

function applySuggestion(prompt: string) {
  promptInput.value = prompt
}

function resetConversation() {
  abortGeneration()
  messages.value = createWelcomeMessages()
}

function abortGeneration() {
  if (activeAbortController) {
    activeAbortController.abort()
    activeAbortController = null
  }
  generating.value = false
}

onBeforeUnmount(abortGeneration)

async function handleGenerate() {
  const prompt = promptInput.value.trim()
  if (!prompt || generating.value) return

  messages.value = [
    ...messages.value,
    {
      id: createFormNodeId('msg_u'),
      role: 'user',
      content: prompt,
      createdAt: formatNow(),
    },
  ]
  promptInput.value = ''
  scrollToBottom()

  activeAbortController = new AbortController()
  generating.value = true
  progressText.value = '正在生成表单结构…'

  try {
    const result = await generateFormSchemaWithAi({
      prompt,
      mode: engineMode.value,
      currentSchema: props.currentSchema,
      signal: activeAbortController.signal,
      onProgress: (text) => {
        progressText.value = text
      },
    })

    messages.value = [
      ...messages.value,
      {
        id: createFormNodeId('msg_a'),
        role: 'assistant',
        content: `已为你生成「${result.title}」，你可以直接预览交互效果，或一键应用到设计画布。`,
        createdAt: formatNow(),
        result,
      },
    ]
  } catch (error) {
    const text = error instanceof Error ? error.message : '生成失败，请重试'
    if (text !== '已取消生成') {
      message.error(text)
    }
    messages.value = [
      ...messages.value,
      {
        id: createFormNodeId('msg_e'),
        role: 'assistant',
        content: text,
        createdAt: formatNow(),
      },
    ]
  } finally {
    generating.value = false
    activeAbortController = null
    scrollToBottom()
  }
}
</script>
