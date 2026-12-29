export type AgentStatus = 'ready' | 'running' | 'paused'

export type AgentMessageRole = 'assistant' | 'system' | 'user'

export type AgentMessageFeedback = 'like' | 'dislike'

export interface AgentToolCall {
  /**
   * @desc 工具调用唯一标识
   */
  id: string

  /**
   * @desc 工具名称
   */
  label: string

  /**
   * @desc 图标名
   */
  icon: string

  /**
   * @desc 执行状态
   */
  status: 'running' | 'done'

  /**
   * @desc 调用摘要说明
   */
  detail?: string

  /**
   * @desc 执行耗时文案
   */
  duration?: string
}

export interface AgentThinking {
  /**
   * @desc 思考摘要标题
   */
  summary: string

  /**
   * @desc 总耗时文案
   */
  duration?: string

  /**
   * @desc 推理步骤列表
   */
  steps: string[]
}

export type AgentReasoningEffort = 'default' | 'low' | 'high' | 'max'

export interface AgentModel {
  id: string
  name: string
  type: 'CHAT' | 'REASON'
  desc: string
  context?: string
  speed?: string
  /**
   * @desc 供应商标识
   */
  providerId?: string
  /**
   * @desc 供应商展示名称
   */
  provider?: string
  /**
   * @desc 供应商图标名（Lucide class，无 Logo 资源时兜底）
   */
  providerIcon?: string
  /**
   * @desc 供应商 Logo 图片资源地址
   */
  providerLogo?: string
  /**
   * @desc 供应商 Logo 是否为单色（暗色模式下自动反色）
   */
  providerLogoMono?: boolean
  /**
   * @desc 是否为常用推荐模型
   */
  favorite?: boolean
}

export interface AgentTool {
  key: string
  label: string
  icon: string
  enabled: boolean
  desc?: string
}

export interface AgentAttachment {
  id: string
  name: string
  size: number
  type: string
}

export interface AgentQueuedTask {
  /**
   * @desc 排队任务唯一标识
   */
  id: string

  /**
   * @desc 待发送的提示词内容
   */
  prompt: string

  /**
   * @desc 随任务一并发送的附件列表
   */
  attachments?: AgentAttachment[]

  /**
   * @desc 入队时间文案
   */
  createTime: string
}

export interface AgentPreset {
  id: string
  title: string
  desc: string
  icon: string
  prompt: string
}

export interface AgentGenerationConfig {
  temperature: number
  topP: number
  maxTokens: number
}

export interface AgentMessage {
  id: string
  role: AgentMessageRole
  content: string
  createTime: string
  model?: string
  status?: 'done' | 'thinking'
  attachments?: AgentAttachment[]
  tools?: string[]
  thinking?: AgentThinking
  toolCalls?: AgentToolCall[]
  followUps?: string[]
  feedback?: AgentMessageFeedback
  regenerated?: boolean
}

export interface ChatItem {
  id: string
  title: string
  createTime: string
  updateTime?: string
  description?: string
  tag?: string
  status?: AgentStatus
  messages?: number
  pinned?: boolean
  archived?: boolean
}

export type SharePlatformKey =
  | 'wechat'
  | 'qq'
  | 'twitter'
  | 'facebook'
  | 'linkedin'
  | 'telegram'

export interface SharePlatform {
  /**
   * @desc 平台标识，同时决定可用的网页分享地址
   */
  key: SharePlatformKey
  /**
   * @desc 平台名称
   */
  label: string
  /**
   * @desc 品牌色，用于 lucide 图标着色
   */
  color: string
  /**
   * @desc lucide 图标名，与 iconImage 二选一
   */
  icon?: string
  /**
   * @desc 品牌图标资源，存在时优先于 icon
   */
  iconImage?: string
}

export interface SharePayload {
  /**
   * @desc 分享链接
   */
  url: string
  /**
   * @desc 分享标题
   */
  title: string
  /**
   * @desc 分享正文，取消息内容摘要
   */
  text: string
}

export interface ShareModalProps {
  /**
   * @desc 是否显示弹窗
   * @default false
   */
  open?: boolean
  /**
   * @desc 分享链接
   */
  url: string
  /**
   * @desc 会话标题，用于分享摘要
   */
  chatTitle?: string
  /**
   * @desc 待分享的消息内容，用于分享摘要
   */
  content?: string
  /**
   * @desc 可选分享平台
   */
  platforms?: SharePlatform[]
}

export interface ShareModalEmits {
  /**
   * @desc 点击复制链接时触发
   */
  (e: 'copy'): void
  /**
   * @desc 选择某个分享平台时触发
   */
  (e: 'share', platform: SharePlatform): void
  /**
   * @desc 显示状态变化时触发
   */
  (e: 'update:open', open: boolean): void
}

export interface ListProps {
  items?: ChatItem[]
  activeId?: string
  collapsed?: boolean
  emptyText?: string
  emptyHint?: string
}

export interface ListEmits {
  (e: 'change', id: string): void
  (e: 'archive', id: string): void
  (e: 'delete', id: string): void
  (e: 'pin', id: string): void
  (e: 'rename', id: string, title: string): void
}

export interface SiderProps {
  items?: ChatItem[]
  activeId?: string
}

export interface SiderEmits extends ListEmits {
  (e: 'create'): void
}

export interface MainProps {
  attachments?: AgentAttachment[]
  chat?: ChatItem
  config?: AgentGenerationConfig
  messages?: AgentMessage[]
  model?: AgentModel
  models?: AgentModel[]
  presets?: AgentPreset[]
  queuedTasks?: AgentQueuedTask[]
  tools?: AgentTool[]
}

export interface MainEmits {
  'add-attachments': [files: File[]]
  ask: [prompt: string]
  'clear-messages': []
  'clear-queue': []
  'continue-generation': []
  'copy-code': [code: string]
  'copy-share': []
  'copy-message': [message: AgentMessage]
  'delete-message': [message: AgentMessage]
  'delete-queue-item': [id: string]
  'edit-message': [id: string, content: string]
  'edit-queue-item': [id: string, prompt: string]
  enqueue: [prompt: string]
  'feedback-message': [id: string, feedback: AgentMessageFeedback]
  'optimize-prompt': [prompt: string]
  regenerate: [message: AgentMessage]
  'remove-attachment': [id: string]
  'reorder-queue': [items: AgentQueuedTask[]]
  'run-queue': []
  'run-queue-item': [id: string]
  'select-model': [id: string]
  send: [prompt: string]
  'share-message': [message: AgentMessage]
  stop: []
  'toggle-tool': [key: string, enabled: boolean]
  'update-config': [config: Partial<AgentGenerationConfig>]
}
