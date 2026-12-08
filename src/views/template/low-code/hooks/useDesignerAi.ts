import { computed, shallowRef } from 'vue'
import { tryOnScopeDispose } from '@vueuse/core'
import { createNodeId } from '../core/schema'
import {
  generateLlmAiPlan,
  generateLocalAiPlan,
  LOW_CODE_AI_SUGGESTIONS,
} from '../core/ai'
import type { AiApplyMode, AiLlmConfig, LowCodeAiPlan } from '../core/ai'
import { loadAiLlmConfig, saveAiLlmConfig } from '../core/persistence'
import type { DesignerApi } from './useDesigner'

export interface LowCodeAiMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  engine?: 'local' | 'llm'
  isError?: boolean
}

function nowLabel() {
  return new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function createMessage(
  role: LowCodeAiMessage['role'],
  content: string,
  extra: Pick<LowCodeAiMessage, 'engine' | 'isError'> = {}
): LowCodeAiMessage {
  return {
    id: createNodeId(`ai-${role}`),
    role,
    content,
    createdAt: nowLabel(),
    ...extra,
  }
}

/**
 * AI 自然语言生成低代码 Schema 状态与流程
 * - 默认使用本地语义引擎（支持自定义字段提取、远程物料识别、自动生成数据源与动作）
 * - 可选配置 OpenAI 兼容大模型接口实时生成 Schema v3
 * - 支持「替换当前页」与「追加到画布/选中容器」两种落盘模式，均可一键撤销
 */
export function useDesignerAi(designer: DesignerApi) {
  const prompt = shallowRef('')
  const busy = shallowRef(false)
  const applyMode = shallowRef<AiApplyMode>('replace')
  const llmConfig = shallowRef<AiLlmConfig>(loadAiLlmConfig())
  const plan = shallowRef<LowCodeAiPlan | undefined>(undefined)

  const messages = shallowRef<LowCodeAiMessage[]>([
    createMessage(
      'assistant',
      '描述你想搭建的页面或模块，我将自动生成标准 Schema v3（含组件树、数据源与交互动作）。支持直接说明字段名、列数及已注册的远程物料。'
    ),
  ])

  let timer: number | undefined
  let abortController: AbortController | undefined

  tryOnScopeDispose(() => {
    if (timer) window.clearTimeout(timer)
    abortController?.abort()
  })

  const canApply = computed(() =>
    Boolean(plan.value && plan.value.components.length > 0)
  )

  const usingLlm = computed(
    () =>
      llmConfig.value.enabled &&
      Boolean(llmConfig.value.baseUrl.trim() && llmConfig.value.apiKey.trim())
  )

  function updateLlmConfig(patch: Partial<AiLlmConfig>) {
    const next = { ...llmConfig.value, ...patch }
    llmConfig.value = next
    saveAiLlmConfig(next)
  }

  async function generate() {
    const text = prompt.value.trim()
    if (!text || busy.value) return

    messages.value = [...messages.value, createMessage('user', text)]
    prompt.value = ''
    busy.value = true
    plan.value = undefined

    if (usingLlm.value) {
      abortController?.abort()
      abortController = new AbortController()
      try {
        const result = await generateLlmAiPlan(
          text,
          llmConfig.value,
          abortController.signal
        )
        plan.value = result
        applyMode.value = result.kind === 'section' ? 'append' : 'replace'
        messages.value = [
          ...messages.value,
          createMessage('assistant', result.summary, { engine: 'llm' }),
        ]
      } catch (error) {
        const reason = error instanceof Error ? error.message : '大模型调用失败'
        // LLM 不可用时提供清晰报错并自动给出本地语义降级方案
        const fallback = generateLocalAiPlan(text, (type) =>
          designer.createNode(type)
        )
        fallback.warnings = [
          `自定义 LLM 调用失败（${reason}），已自动降级为本地语义引擎生成`,
          ...fallback.warnings,
        ]
        plan.value = fallback
        messages.value = [
          ...messages.value,
          createMessage(
            'assistant',
            `LLM 调用异常，已切换本地语义引擎完成生成：${fallback.summary}`,
            { engine: 'local', isError: true }
          ),
        ]
      } finally {
        busy.value = false
      }
      return
    }

    if (timer) window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      const next = generateLocalAiPlan(text, (type) =>
        designer.createNode(type)
      )
      plan.value = next
      applyMode.value = next.kind === 'section' ? 'append' : 'replace'
      messages.value = [
        ...messages.value,
        createMessage('assistant', next.summary, { engine: 'local' }),
      ]
      busy.value = false
      timer = undefined
    }, 320)
  }

  function applyPlan(mode: AiApplyMode = applyMode.value): boolean {
    const current = plan.value
    if (!current) return false
    const applied = designer.applyAiPlan(current, mode)
    if (!applied) return false

    messages.value = [
      ...messages.value,
      createMessage(
        'assistant',
        mode === 'append'
          ? `已追加到当前画布（支持 Ctrl+Z 撤销），可继续拖拽微调。`
          : `已替换「${designer.activePageMeta.value.name}」（支持 Ctrl+Z 撤销），可在画布继续编辑。`
      ),
    ]
    plan.value = undefined
    return true
  }

  function useSuggestion(value: string) {
    prompt.value = value
  }

  function clearMessages() {
    messages.value = [messages.value[0]]
    plan.value = undefined
  }

  return {
    prompt,
    busy,
    applyMode,
    llmConfig,
    usingLlm,
    messages,
    plan,
    canApply,
    suggestions: LOW_CODE_AI_SUGGESTIONS,
    updateLlmConfig,
    generate,
    applyPlan,
    useSuggestion,
    clearMessages,
  }
}
