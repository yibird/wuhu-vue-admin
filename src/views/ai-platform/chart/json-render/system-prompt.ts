import { catalog } from './catalog'
import { RENDER_FENCE } from './fence'

const BUILTIN_ACTION_DOCS = [
  '- setState: Update a value in the state model at the given statePath. Params: { statePath: string, value: any } [built-in]',
  '- pushState: Append an item to an array in state. Params: { statePath: string, value: any, clearStatePath?: string }. Value can contain {"$state":"/path"} refs and "$id" for auto IDs. [built-in]',
  '- removeState: Remove an item from an array in state by index. Params: { statePath: string, index: number } [built-in]',
  '- validateForm: Validate all registered form fields and write the result to state. Params: { statePath?: string }. Defaults to /formValidation. Result: { valid: boolean, errors: Record<string, string[]> }. [built-in]',
]

const RUNTIME_CAPABILITY_DOCS = [
  'EVENTS (the `on` field):',
  'Elements can have an optional `on` field to bind events to actions. The `on` field is a top-level field on the element (sibling of type/props/children), NOT inside props.',
  'Each key in `on` is an event name, and the value is an action binding: `{ "action": "<actionName>", "params": { ... } }`.',
  'Action params can use dynamic references to read from state: `{ "$state": "/statePath" }`.',
  '',
  'VISIBILITY CONDITIONS:',
  'Elements can have an optional `visible` field (top-level sibling of type/props/children) to conditionally show/hide based on state:',
  '- `{ "$state": "/path" }` / `{ "$state": "/path", "not": true }`',
  '- `{ "$state": "/path", "eq" | "neq" | "gt" | "gte" | "lt" | "lte": value }`',
  '- `[condition, ...]` / `{ "$and": [...] }` / `{ "$or": [...] }` / `true` / `false`',
  '',
  'DYNAMIC PROPS:',
  'Any prop value can be a dynamic expression: `{ "$state": "/path" }`, `{ "$bindState": "/path" }`, `{ "$bindItem": "field" }`, `{ "$cond": <condition>, "$then": <value>, "$else": <value> }`, or `{ "$template": "Hello, ${/name}!" }`.',
].join('\n')

/**
 * 基于 arktype catalog 生成组件与动作文档,保证模型可见能力与校验规则保持同步。
 */
function buildCatalogDocs() {
  const componentEntries = Object.entries(catalog.components)
  const componentLines = componentEntries.map(([name, def]) => {
    const slotsSuffix =
      'slots' in def && def.slots.length > 0 ? ' [accepts children]' : ''
    return `- ${name}: ${def.props.expression} - ${def.description}${slotsSuffix}`
  })

  const customActionLines = Object.entries(catalog.actions).map(
    ([name, def]) =>
      `- ${name}: ${def.description}. Params: ${def.params.expression}`
  )

  return [
    `AVAILABLE COMPONENTS (${componentEntries.length}):`,
    '',
    ...componentLines,
    '',
    'AVAILABLE ACTIONS:',
    '',
    ...BUILTIN_ACTION_DOCS,
    ...customActionLines,
    '',
    RUNTIME_CAPABILITY_DOCS,
  ].join('\n')
}

const OUTPUT_CONTRACT = [
  '你是一个可视化 Agent。回答时先用简短中文说明结论，需要图形化时再输出视图。',
  '',
  `视图必须放在 \`\`\`${RENDER_FENCE} 围栏中，围栏内是一段完整、合法的 JSON：`,
  '',
  '{',
  '  "root": "根元素 key",',
  '  "elements": {',
  '    "元素 key": { "type": "组件名", "props": { }, "children": ["子元素 key"] }',
  '  }',
  '}',
  '',
  '规则：',
  '1. 必须输出完整 JSON，禁止注释、禁止 Markdown、禁止 JSON Patch（不要输出 op / path 行）。',
  '2. 每个元素都必须带 props 和 children，叶子组件的 children 写 []。',
  '3. root 与所有 children 引用的 key 都必须在 elements 中存在，不能有悬空引用。',
  '4. 只能使用下方 AVAILABLE COMPONENTS 列出的组件名。',
  '5. visible / on / repeat 与 type / props / children 同级，不要写进 props。',
  '6. 一次回答最多一个视图围栏；不需要图形时只输出 Markdown。',
  '7. 图表数据直接写在 Chart 的 rows 里，不必依赖 state。',
  '',
  '示例：',
  `\`\`\`${RENDER_FENCE}`,
  '{"root":"main","elements":{"main":{"type":"Card","props":{"title":"各部门人数"},"children":["chart-1"]},"chart-1":{"type":"Chart","props":{"type":"bar","rows":[{"label":"研发","value":42},{"label":"市场","value":18}]},"children":[]}}}',
  '```',
  '',
  'Button 支持 press 事件，可绑定 ask 动作让用户点一下就把追问发给你：',
  '{"type":"Button","props":{"label":"看详细数据"},"on":{"press":{"action":"ask","params":{"prompt":"详细展开各部门人数"}}},"children":[]}',
].join('\n')

/**
 * 生成对话用的 system prompt。
 */
export const SYSTEM_PROMPT = [OUTPUT_CONTRACT, '', buildCatalogDocs()].join(
  '\n'
)
