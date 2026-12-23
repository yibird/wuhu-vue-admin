<template>
  <div class="min-h-0 flex-1 flex flex-col">
    <header
      class="flex-between-center shrink-0 gap-6 border-0 b-b-1-secondary px-12 py-8"
    >
      <div class="flex-y-center min-w-0 gap-6">
        <span
          class="rounded-4 px-5 py-1 text-10px font-500"
          :class="
            usingLlm
              ? 'bg-success/10 text-success'
              : 'bg-primary/8 text-primary'
          "
        >
          {{ usingLlm ? `LLM · ${llmConfig.model}` : '本地语义引擎' }}
        </span>
      </div>

      <div class="flex-y-center gap-4">
        <a-popover placement="bottomRight" trigger="click">
          <a-tooltip title="提示词模板">
            <button class="toolbar-icon-button-sm" type="button">
              <Icon name="i-lucide:lightbulb" :size="14" />
            </button>
          </a-tooltip>
          <template #content>
            <div class="w-290px grid gap-6">
              <button
                v-for="item in suggestions"
                :key="item.id"
                class="lc-ai-suggestion"
                type="button"
                @click="useSuggestion(item.prompt)"
              >
                <div class="flex-between-center gap-6">
                  <span
                    class="inline-flex-y-center gap-5 text-xs text-main font-600"
                  >
                    <Icon :name="item.icon" :size="13" class="text-primary" />
                    {{ item.title }}
                  </span>
                  <span
                    class="rounded-4 bg-secondary px-4 text-10px text-muted"
                  >
                    {{ item.tag }}
                  </span>
                </div>
                <span class="mt-3 line-clamp-2 text-11px text-secondary">
                  {{ item.prompt }}
                </span>
              </button>
            </div>
          </template>
        </a-popover>

        <a-popover placement="bottomRight" trigger="click">
          <a-tooltip title="接入自定义大模型（OpenAI 兼容接口）">
            <button class="toolbar-icon-button-sm" type="button">
              <Icon name="i-lucide:settings-2" :size="14" />
            </button>
          </a-tooltip>
          <template #content>
            <div class="w-280px grid gap-8">
              <div class="flex-between-center">
                <span class="text-xs text-main font-600">自定义 LLM 接口</span>
                <a-switch
                  :checked="llmConfig.enabled"
                  @change="updateLlmConfig({ enabled: Boolean($event) })"
                />
              </div>
              <div class="text-11px text-muted">
                未开启或调用异常时自动使用本地语义引擎（零网络依赖）。
              </div>
              <label class="grid gap-3">
                <span class="text-11px text-secondary">API Base URL</span>
                <a-input
                  :value="llmConfig.baseUrl"
                  placeholder="https://api.openai.com/v1"
                  @change="
                    updateLlmConfig({
                      baseUrl: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
              </label>
              <label class="grid gap-3">
                <span class="text-11px text-secondary">API Key</span>
                <a-input-password
                  :value="llmConfig.apiKey"
                  placeholder="sk-..."
                  @change="
                    updateLlmConfig({
                      apiKey: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
              </label>
              <label class="grid gap-3">
                <span class="text-11px text-secondary">模型名称</span>
                <a-input
                  :value="llmConfig.model"
                  placeholder="gpt-4o-mini"
                  @change="
                    updateLlmConfig({
                      model: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
              </label>
            </div>
          </template>
        </a-popover>

        <a-tooltip title="清空对话">
          <button
            class="toolbar-icon-button-sm"
            type="button"
            @click="clearMessages"
          >
            <Icon name="i-lucide:eraser" :size="13" />
          </button>
        </a-tooltip>
      </div>
    </header>

    <div class="min-h-0 flex-1">
      <Scrollbar class="h-full">
        <div class="grid gap-10 p-12">
          <!-- 对话流 -->
          <div
            v-for="item in messages"
            :key="item.id"
            class="flex"
            :class="item.role === 'user' ? 'justify-end' : 'justify-start'"
          >
            <div
              class="max-w-[92%] rounded-8 px-10 py-7 text-xs leading-18px"
              :class="
                item.role === 'user'
                  ? 'bg-primary text-white'
                  : item.isError
                    ? 'bg-warning/10 text-warning b-1-warning/30'
                    : 'bg-secondary text-regular'
              "
            >
              <p class="m-0">{{ item.content }}</p>
              <span class="mt-3 block text-10px opacity-60">
                {{ item.createdAt }}
              </span>
            </div>
          </div>

          <div v-if="busy" class="flex-y-center gap-6 text-xs text-muted">
            <Icon
              name="i-lucide:loader-circle"
              :size="13"
              class="animate-spin text-primary"
            />
            <span>正在解析语义并构建低代码 Schema…</span>
          </div>

          <!-- 待应用的 Schema 方案预览卡 -->
          <section
            v-if="plan"
            class="overflow-hidden rounded-8 b-1-primary/30 bg-container"
          >
            <header class="b-b-1-primary/20 bg-primary/5 px-10 py-8">
              <div class="flex-between-center gap-6">
                <div class="min-w-0">
                  <div class="truncate text-xs text-main font-600">
                    {{ plan.title }}
                  </div>
                  <div class="mt-2 text-10px text-muted">
                    {{ plan.summary }}
                  </div>
                </div>
                <button
                  class="lc-json-toggle"
                  type="button"
                  @click="showJson = !showJson"
                >
                  {{ showJson ? '摘要' : 'Schema' }}
                </button>
              </div>
            </header>

            <div v-if="showJson" class="max-h-240px overflow-auto p-8">
              <pre
                class="m-0 font-mono text-10px text-secondary leading-15px"
                >{{ planJsonPreview }}</pre>
            </div>

            <div v-else class="grid gap-6 p-10">
              <div
                v-for="(item, idx) in plan.highlights"
                :key="`h-${idx}`"
                class="flex-y-center gap-6 text-11px text-regular"
              >
                <Icon
                  name="i-lucide:circle-check"
                  :size="12"
                  class="shrink-0 text-success"
                />
                <span class="min-w-0">{{ item }}</span>
              </div>

              <div
                v-for="(warn, idx) in plan.warnings"
                :key="`w-${idx}`"
                class="flex-y-center gap-6 text-11px text-warning"
              >
                <Icon
                  name="i-lucide:triangle-alert"
                  :size="12"
                  class="shrink-0"
                />
                <span class="min-w-0">{{ warn }}</span>
              </div>

              <div v-if="plan.fields.length" class="flex flex-wrap gap-4 pt-2">
                <span
                  v-for="field in plan.fields"
                  :key="field.key"
                  class="rounded-4 bg-secondary px-6 py-2 text-10px text-secondary"
                >
                  {{ field.label }} · {{ field.type }}
                </span>
              </div>
            </div>

            <div
              class="grid grid-cols-2 gap-6 border-0 b-t-1-secondary bg-secondary/40 p-8"
            >
              <a-button type="primary" @click="apply('replace')">
                替换当前页
              </a-button>
              <a-button @click="apply('append')"> 追加到画布 </a-button>
            </div>
          </section>
        </div>
      </Scrollbar>
    </div>

    <footer class="shrink-0 border-0 b-t-1-secondary p-10">
      <textarea
        v-model="prompt"
        class="lc-ai-input"
        placeholder="描述目标页面或区块，如：生成合同管理列表页，包含合同编号、甲方客户、金额、签署日期和状态，带筛选和统计卡片"
        @keydown.ctrl.enter.prevent="generate"
        @keydown.meta.enter.prevent="generate"
      />
      <div class="mt-8 flex-between-center gap-6">
        <span class="text-10px text-muted">Ctrl + Enter 发送</span>
        <a-button
          type="primary"
          :disabled="busy || !prompt.trim()"
          @click="generate"
        >
          <template #icon>
            <Icon
              :name="busy ? 'i-lucide:loader-circle' : 'i-lucide:wand-sparkles'"
              :size="13"
              :class="{ 'animate-spin': busy }"
            />
          </template>
          {{ busy ? '生成中' : '生成 Schema' }}
        </a-button>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'

import type { AiApplyMode } from '../../core'
import { useDesignerAi, useDesignerContext } from '../../hooks'

const designer = useDesignerContext()
const showJson = shallowRef(false)

const {
  prompt,
  busy,
  llmConfig,
  usingLlm,
  messages,
  plan,
  suggestions,
  updateLlmConfig,
  generate,
  applyPlan,
  useSuggestion,
  clearMessages,
} = useDesignerAi(designer)

const planJsonPreview = computed(() =>
  plan.value
    ? JSON.stringify(
        {
          components: plan.value.components,
          queries: plan.value.queries,
          variables: plan.value.variables,
          actions: plan.value.actions,
        },
        null,
        2
      )
    : ''
)

function apply(mode: AiApplyMode) {
  if (!applyPlan(mode)) return
  showJson.value = false
  message.success(
    mode === 'append'
      ? '已追加到画布（可 Ctrl+Z 撤销）'
      : '已替换当前页面（可 Ctrl+Z 撤销）'
  )
}
</script>

<style scoped lang="less">
.lc-ai-suggestion {
  display: grid;
  padding: 8px 10px;
  text-align: left;
  cursor: pointer;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 7px;
  transition:
    border-color 140ms ease,
    background-color 140ms ease;

  &:hover {
    background: rgb(var(--w-color-primary) / 4%);
    border-color: rgb(var(--w-color-primary) / 45%);
  }
}

.lc-ai-input {
  box-sizing: border-box;
  width: 100%;
  height: 70px;
  padding: 8px 10px;
  font-size: 12px;
  line-height: 18px;
  color: rgb(var(--w-text-main));
  resize: none;
  outline: none;
  background: rgb(var(--w-bg-secondary));
  border: 1px solid rgb(var(--w-border-regular));
  border-radius: 7px;
  transition: border-color 140ms ease;

  &:focus {
    border-color: rgb(var(--w-color-primary));
  }
}

.lc-json-toggle {
  flex: none;
  padding: 2px 7px;
  font-size: 10px;
  font-weight: 500;
  color: rgb(var(--w-color-primary));
  cursor: pointer;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-color-primary) / 30%);
  border-radius: 4px;
}
</style>
