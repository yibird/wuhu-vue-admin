export type ProviderProtocol =
  | 'openai-compatible'
  | 'anthropic'
  | 'google-generative-ai'

/**
 * 供应商预设标识，'custom' 表示自定义供应商
 */
export type ProviderPresetKey =
  | 'deepseek'
  | 'anthropic'
  | 'openai'
  | 'google'
  | 'qwen'
  | 'zhipu'
  | 'moonshot'
  | 'doubao'
  | 'siliconflow'
  | 'openrouter'
  | 'ollama'
  | 'custom'

/**
 * 主流供应商预设项
 */
export interface ProviderPresetOption {
  /**
   * 预设唯一标识
   */
  value: ProviderPresetKey
  /**
   * 展示名称，保存预设时作为供应商名称
   */
  label: string
  /**
   * 副标题说明，如 GPT、Claude、Gemini
   */
  subtitle: string
  /**
   * 额外检索关键词
   */
  keywords: string[]
  /**
   * 默认图标类名（无内置 Logo 资源时兜底）
   */
  icon: string
  /**
   * 内置供应商 Logo 资源地址
   */
  logo?: string
  /**
   * 内置 Logo 是否为单色（暗色模式下自动反色）
   */
  logoMono?: boolean
  /**
   * 图标主色
   */
  accent: string
  /**
   * 图标浅色背景
   */
  softBackground: string
  /**
   * 默认调用协议
   */
  protocol: ProviderProtocol
  /**
   * 默认 API Endpoint，自定义供应商为空
   */
  endpoint: string
}

export interface ProviderItem {
  id: string
  /**
   * 供应商预设标识，自定义供应商为 'custom'
   */
  providerKey: ProviderPresetKey
  name: string
  /**
   * 自定义供应商 Logo 地址，支持 http(s) URL 或本地上传的图片 Data URL
   */
  logoUrl?: string
  protocol: ProviderProtocol
  endpoint: string
  /**
   * 已掩码的 API Key,仅用于列表展示
   */
  apiKeyMasked: string
  description: string
  createdAt: string
}

export interface ProviderQuery {
  current: number
  pageSize: number
  keyword?: string
  protocol?: ProviderProtocol
}

export interface ProviderCreateInput {
  providerKey: ProviderPresetKey
  name: string
  logoUrl?: string
  protocol: ProviderProtocol
  endpoint: string
  apiKey: string
  description: string
}
