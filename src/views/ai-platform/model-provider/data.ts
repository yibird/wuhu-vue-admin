import dayjs from 'dayjs'
import { HTTP_STATUS } from '@/constants'
import deepseekLogo from '@/assets/svg/providers/deepseek.svg'
import anthropicLogo from '@/assets/svg/providers/anthropic.svg'
import openaiLogo from '@/assets/svg/providers/openai.svg'
import googleLogo from '@/assets/svg/providers/google.svg'
import qwenLogo from '@/assets/svg/providers/qwen.svg'
import zhipuLogo from '@/assets/svg/providers/zhipu.svg'
import moonshotLogo from '@/assets/svg/providers/moonshot.svg'
import doubaoLogo from '@/assets/svg/providers/doubao.svg'
import siliconflowLogo from '@/assets/svg/providers/siliconflow.svg'
import openrouterLogo from '@/assets/svg/providers/openrouter.svg'
import ollamaLogo from '@/assets/svg/providers/ollama.svg'
import type { PageResult, Result } from '#/http'
import type {
  ProviderCreateInput,
  ProviderItem,
  ProviderPresetKey,
  ProviderPresetOption,
  ProviderProtocol,
  ProviderQuery,
} from './types'

export const ALLOWED_LOGO_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
] as const

export const MAX_LOGO_FILE_SIZE = 2 * 1024 * 1024

export const providerPresetOptions: ProviderPresetOption[] = [
  {
    value: 'deepseek',
    label: 'DeepSeek',
    subtitle: 'R1 / V3',
    keywords: ['deepseek', 'r1', 'v3', '深度求索'],
    icon: 'i-lucide:fish',
    logo: deepseekLogo,
    accent: '#0891B2',
    softBackground: '#CFFAFE',
    protocol: 'openai-compatible',
    endpoint: 'https://api.deepseek.com/v1',
  },
  {
    value: 'anthropic',
    label: 'Anthropic',
    subtitle: 'Claude',
    keywords: ['anthropic', 'claude', 'sonnet', 'opus', 'haiku'],
    icon: 'i-lucide:brain',
    logo: anthropicLogo,
    accent: '#C2410C',
    softBackground: '#FFEDD5',
    protocol: 'anthropic',
    endpoint: 'https://api.anthropic.com/v1',
  },
  {
    value: 'openai',
    label: 'OpenAI',
    subtitle: 'GPT',
    keywords: ['openai', 'gpt', 'chatgpt', 'o1', 'o3', 'o4'],
    icon: 'i-lucide:sparkles',
    logo: openaiLogo,
    logoMono: true,
    accent: '#2563EB',
    softBackground: '#DBEAFE',
    protocol: 'openai-compatible',
    endpoint: 'https://api.openai.com/v1',
  },
  {
    value: 'google',
    label: 'Google',
    subtitle: 'Gemini',
    keywords: ['google', 'gemini'],
    icon: 'i-lucide:gem',
    logo: googleLogo,
    accent: '#16A34A',
    softBackground: '#DCFCE7',
    protocol: 'google-generative-ai',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    value: 'qwen',
    label: '通义千问',
    subtitle: 'Qwen',
    keywords: ['qwen', 'tongyi', 'dashscope', 'aliyun', '通义', '千问'],
    icon: 'i-lucide:cloud-cog',
    logo: qwenLogo,
    accent: '#EA580C',
    softBackground: '#FFEDD5',
    protocol: 'openai-compatible',
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  },
  {
    value: 'zhipu',
    label: '智谱 AI',
    subtitle: 'GLM',
    keywords: ['zhipu', 'glm', 'bigmodel', '智谱'],
    icon: 'i-lucide:layers-3',
    logo: zhipuLogo,
    accent: '#4F46E5',
    softBackground: '#E0E7FF',
    protocol: 'openai-compatible',
    endpoint: 'https://open.bigmodel.cn/api/paas/v4',
  },
  {
    value: 'moonshot',
    label: 'Moonshot',
    subtitle: 'Kimi',
    keywords: ['moonshot', 'kimi', '月之暗面'],
    icon: 'i-lucide:moon',
    logo: moonshotLogo,
    logoMono: true,
    accent: '#7C3AED',
    softBackground: '#EDE9FE',
    protocol: 'openai-compatible',
    endpoint: 'https://api.moonshot.cn/v1',
  },
  {
    value: 'doubao',
    label: '火山方舟',
    subtitle: '豆包 / Doubao',
    keywords: ['doubao', 'volcengine', 'ark', 'bytedance', '豆包', '火山'],
    icon: 'i-lucide:flame',
    logo: doubaoLogo,
    accent: '#DC2626',
    softBackground: '#FEE2E2',
    protocol: 'openai-compatible',
    endpoint: 'https://ark.cn-beijing.volces.com/api/v3',
  },
  {
    value: 'siliconflow',
    label: '硅基流动',
    subtitle: 'SiliconFlow',
    keywords: ['siliconflow', '硅基'],
    icon: 'i-lucide:zap',
    logo: siliconflowLogo,
    accent: '#7E22CE',
    softBackground: '#F3E8FF',
    protocol: 'openai-compatible',
    endpoint: 'https://api.siliconflow.cn/v1',
  },
  {
    value: 'openrouter',
    label: 'OpenRouter',
    subtitle: '多模型聚合',
    keywords: ['openrouter', 'aggregator'],
    icon: 'i-lucide:network',
    logo: openrouterLogo,
    logoMono: true,
    accent: '#0F766E',
    softBackground: '#CCFBF1',
    protocol: 'openai-compatible',
    endpoint: 'https://openrouter.ai/api/v1',
  },
  {
    value: 'ollama',
    label: 'Ollama',
    subtitle: '本地部署',
    keywords: ['ollama', 'local', '本地'],
    icon: 'i-lucide:server',
    logo: ollamaLogo,
    logoMono: true,
    accent: '#334155',
    softBackground: '#E2E8F0',
    protocol: 'openai-compatible',
    endpoint: 'http://localhost:11434/v1',
  },
  {
    value: 'custom',
    label: '自定义供应商',
    subtitle: '手动输入名称，可选 Logo',
    keywords: ['custom', 'other', '自定义', '其他'],
    icon: 'i-lucide:blocks',
    accent: '#475569',
    softBackground: '#E2E8F0',
    protocol: 'openai-compatible',
    endpoint: '',
  },
]

const customPreset = providerPresetOptions[providerPresetOptions.length - 1]

export function getProviderPreset(
  providerKey: ProviderPresetKey | string | undefined
): ProviderPresetOption {
  return (
    providerPresetOptions.find((option) => option.value === providerKey) ??
    customPreset
  )
}

export function matchesProviderPreset(
  option: ProviderPresetOption,
  input: string
) {
  const keyword = input.trim().toLowerCase()
  if (!keyword) return true
  return (
    option.label.toLowerCase().includes(keyword) ||
    option.subtitle.toLowerCase().includes(keyword) ||
    option.value.toLowerCase().includes(keyword) ||
    option.keywords.some((item) => item.toLowerCase().includes(keyword))
  )
}

const DATA_IMAGE_URL_PATTERN =
  /^data:image\/(?:png|jpeg|webp|gif|svg\+xml);base64,[a-z0-9+/=\s]+$/i

/**
 * 校验自定义 Logo 地址是否为安全的 http(s) 链接或允许的图片 Data URL
 */
export function isValidLogoUrl(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return true
  if (DATA_IMAGE_URL_PATTERN.test(trimmed)) return true
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export const protocolOptions: Array<{
  label: string
  value: ProviderProtocol
}> = [
  { label: 'OpenAI Compatible', value: 'openai-compatible' },
  { label: 'Anthropic Messages', value: 'anthropic' },
  { label: 'Google Generative AI', value: 'google-generative-ai' },
]

export const protocolLabels: Record<ProviderProtocol, string> = {
  'openai-compatible': 'OpenAI Compatible',
  anthropic: 'Anthropic Messages',
  'google-generative-ai': 'Google Generative AI',
}

/**
 * 取协议展示名,未匹配到时回退为原始值
 *
 * @param protocol 协议标识
 * @returns 协议展示名
 */
export function getProtocolLabel(protocol: string) {
  return protocolLabels[protocol as ProviderProtocol] ?? protocol
}

/**
 * 掩码展示 API Key,只保留末 4 位
 *
 * @param apiKey 原始密钥
 * @returns 掩码后的展示文本
 */
function maskApiKey(apiKey: string) {
  const tail = apiKey.slice(-4)
  return tail ? `••••••••${tail}` : '未配置'
}

const seedProviders: ProviderItem[] = [
  {
    id: 'provider-openai',
    providerKey: 'openai',
    name: 'OpenAI',
    protocol: 'openai-compatible',
    endpoint: 'https://api.openai.com/v1',
    apiKeyMasked: '••••••••7Kd2',
    description: '官方接口,用于 GPT 系列模型',
    createdAt: '2026-03-02 10:12',
  },
  {
    id: 'provider-anthropic',
    providerKey: 'anthropic',
    name: 'Anthropic',
    protocol: 'anthropic',
    endpoint: 'https://api.anthropic.com/v1',
    apiKeyMasked: '••••••••9Fa1',
    description: 'Claude 系列模型',
    createdAt: '2026-03-05 14:38',
  },
  {
    id: 'provider-zhipu',
    providerKey: 'zhipu',
    name: '智谱 AI',
    protocol: 'openai-compatible',
    endpoint: 'https://open.bigmodel.cn/api/paas/v4',
    apiKeyMasked: '••••••••3Bc8',
    description: 'GLM 系列模型',
    createdAt: '2026-04-11 09:20',
  },
  {
    id: 'provider-deepseek',
    providerKey: 'deepseek',
    name: 'DeepSeek',
    protocol: 'openai-compatible',
    endpoint: 'https://api.deepseek.com/v1',
    apiKeyMasked: '••••••••5Xy6',
    description: '推理与代码场景',
    createdAt: '2026-05-08 16:02',
  },
  {
    id: 'provider-google',
    providerKey: 'google',
    name: 'Google',
    protocol: 'google-generative-ai',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
    apiKeyMasked: '••••••••1Qw9',
    description: 'Gemini 系列模型',
    createdAt: '2026-06-19 11:45',
  },
]

/**
 * 前端内存数据源,mock 接口基于它做筛选与分页;
 * 接入真实后端时只需替换下方两个 api 函数。
 */
let providers: ProviderItem[] = seedProviders.map((item) => ({ ...item }))

/**
 * 模拟网络往返,便于观察表格 loading 状态
 *
 * @param ms 延迟毫秒数
 */
function delay(ms = 220) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

export async function getProviderPageListApi(
  query: ProviderQuery
): Promise<Result<PageResult<ProviderItem>>> {
  await delay()

  const keyword = query.keyword?.trim().toLowerCase()
  const filtered = providers.filter((item) => {
    const matchesKeyword =
      !keyword ||
      [item.name, item.endpoint, item.description].some((value) =>
        value.toLowerCase().includes(keyword)
      )
    const matchesProtocol = !query.protocol || item.protocol === query.protocol
    return matchesKeyword && matchesProtocol
  })

  const start = (query.current - 1) * query.pageSize
  return {
    code: HTTP_STATUS.Ok,
    message: '请求成功',
    data: {
      list: filtered.slice(start, start + query.pageSize),
      current: query.current,
      pageSize: query.pageSize,
      total: filtered.length,
      totalPage: Math.max(1, Math.ceil(filtered.length / query.pageSize)),
    },
  }
}

export async function createProviderApi(
  input: ProviderCreateInput
): Promise<Result<ProviderItem>> {
  await delay()

  const isCustom = input.providerKey === 'custom'
  const preset = getProviderPreset(input.providerKey)
  const trimmedLogoUrl = input.logoUrl?.trim()
  const logoUrl =
    isCustom && trimmedLogoUrl && isValidLogoUrl(trimmedLogoUrl)
      ? trimmedLogoUrl
      : undefined

  const item: ProviderItem = {
    id: `provider-${Date.now().toString(36)}`,
    providerKey: input.providerKey,
    name: isCustom ? input.name.trim() : preset.label,
    ...(logoUrl ? { logoUrl } : {}),
    protocol: input.protocol,
    endpoint: input.endpoint.trim(),
    apiKeyMasked: maskApiKey(input.apiKey),
    description: input.description.trim(),
    createdAt: dayjs().format('YYYY-MM-DD HH:mm'),
  }
  providers = [item, ...providers]

  return { code: HTTP_STATUS.Ok, message: '请求成功', data: item }
}
