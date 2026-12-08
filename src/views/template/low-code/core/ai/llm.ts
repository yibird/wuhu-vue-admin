import { componentRegistry } from '../registry'
import { createNodeId, normalizeComponentSchema } from '../schema'
import type { AiLlmConfig, LowCodeAiPlan } from './types'
import type { ComponentSchema } from '../schema/types'

function buildSystemPrompt(): string {
  const catalog = componentRegistry.list().map((item) => ({
    type: item.definition.type,
    title: item.definition.title,
    acceptsChildren: !!item.definition.acceptsChildren,
    props: item.definition.props.map((p) => `${p.key}(${p.type})`).slice(0, 8),
  }))

  return [
    '你是 Wuhu Low-Code v3 Schema 生成专家。',
    '请仅返回合法的 JSON 对象（不要包含 Markdown 代码块或多余解释），格式如下：',
    '{',
    '  "title": "页面标题",',
    '  "summary": "一句话结构说明",',
    '  "kind": "table | form | dashboard | detail | landing | section",',
    '  "highlights": ["要点1", "要点2"],',
    '  "components": [',
    '    { "id": "node-1", "type": "Flex", "name": "根容器", "style": { "layout": "flex", "direction": "column", "gap": 16, "padding": "24px" }, "props": {}, "children": [] }',
    '  ]',
    '}',
    '可用组件目录（必须严格使用其中已注册的 type）：',
    JSON.stringify(catalog),
  ].join('\n')
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(trimmed)
  const text = fenced ? fenced[1].trim() : trimmed
  const firstBrace = text.indexOf('{')
  const lastBrace = text.lastIndexOf('}')
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new Error('模型响应中未找到有效 JSON 对象')
  }
  return JSON.parse(text.slice(firstBrace, lastBrace + 1)) as Record<
    string,
    unknown
  >
}

function assignFreshIds(node: ComponentSchema): ComponentSchema {
  return {
    ...node,
    id: createNodeId(node.type),
    children: node.children?.map(assignFreshIds),
  }
}

/**
 * 调用 OpenAI 兼容接口生成低代码 Schema v3
 */
export async function generateLlmAiPlan(
  prompt: string,
  config: AiLlmConfig,
  signal?: AbortSignal
): Promise<LowCodeAiPlan> {
  const baseUrl = config.baseUrl.replace(/\/+$/, '')
  if (!baseUrl || !config.apiKey.trim()) {
    throw new Error('请先填写有效的 API Base URL 与 API Key')
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: config.model.trim() || 'gpt-4o-mini',
      temperature: 0.2,
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user', content: prompt.trim() },
      ],
    }),
    signal,
  })

  if (!response.ok) {
    throw new Error(`LLM 接口请求失败 (HTTP ${response.status})`)
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const content = payload.choices?.[0]?.message?.content
  if (!content) {
    throw new Error('LLM 返回内容为空')
  }

  const parsed = extractJsonObject(content)
  const rawComponents = Array.isArray(parsed.components)
    ? parsed.components
    : []
  const components = rawComponents
    .map((item) => normalizeComponentSchema(item))
    .filter((item): item is ComponentSchema => item !== null)
    .map(assignFreshIds)

  if (!components.length) {
    throw new Error('LLM 未产出任何合法组件节点')
  }

  const warnings: string[] = []
  const verifyTypes = (list: ComponentSchema[]) => {
    for (const node of list) {
      if (!componentRegistry.has(node.type)) {
        warnings.push(
          `节点 "${node.name || node.id}" 引用了未注册组件 ${node.type}`
        )
      }
      if (node.children?.length) verifyTypes(node.children)
    }
  }
  verifyTypes(components)

  const kindRaw = String(parsed.kind ?? 'form')
  const kind = (
    ['dashboard', 'table', 'form', 'detail', 'landing', 'section'].includes(
      kindRaw
    )
      ? kindRaw
      : 'form'
  ) as LowCodeAiPlan['kind']

  return {
    id: createNodeId('ai-llm'),
    engine: 'llm',
    kind,
    title: String(parsed.title ?? 'AI 生成页面'),
    summary: String(
      parsed.summary ?? `大模型已生成 ${components.length} 个根节点`
    ),
    prompt: prompt.trim(),
    components,
    fields: [],
    highlights: Array.isArray(parsed.highlights)
      ? parsed.highlights.map(String)
      : [
          `使用模型：${config.model || 'custom'}`,
          `根节点数：${components.length}`,
        ],
    warnings,
  }
}
