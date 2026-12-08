import type {
  ActionSchema,
  ComponentSchema,
  DataSourceSchema,
  QuerySchema,
  VariableSchema,
} from '../schema/types'

/**
 * AI 识别出的页面或区块类型
 */
export type AiPageKind =
  | 'dashboard'
  | 'table'
  | 'form'
  | 'detail'
  | 'landing'
  | 'section'

/**
 * AI 应用到画布的方式
 * - `replace`: 替换当前页面内容
 * - `append`: 追加到画布末尾或当前选中的容器内
 */
export type AiApplyMode = 'replace' | 'append'

/**
 * 自然语言解析出的字段描述
 */
export interface AiParsedField {
  key: string
  label: string
  type: string
  required?: boolean
  props?: Record<string, unknown>
}

/**
 * 可选自定义 OpenAI 兼容大模型配置
 */
export interface AiLlmConfig {
  enabled: boolean
  baseUrl: string
  apiKey: string
  model: string
}

/**
 * AI 生成结果方案（包含组件树与可选的数据源/查询/变量/动作）
 */
export interface LowCodeAiPlan {
  id: string
  engine: 'local' | 'llm'
  kind: AiPageKind
  title: string
  summary: string
  prompt: string
  components: ComponentSchema[]
  dataSources?: DataSourceSchema[]
  queries?: QuerySchema[]
  variables?: VariableSchema[]
  actions?: ActionSchema[]
  fields: AiParsedField[]
  highlights: string[]
  warnings: string[]
}

/**
 * 示例提示词卡片
 */
export interface LowCodeAiSuggestion {
  id: string
  title: string
  tag: string
  icon: string
  prompt: string
}

/**
 * 节点创建工厂
 */
export type NodeFactory = (type: string) => ComponentSchema | undefined
