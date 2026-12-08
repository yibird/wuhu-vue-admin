import { TOKEN_KEY } from '@/constants'
import { AUTH_WHITE_LIST } from './constant'
import { resetSessionExpiredNotification } from './sse'
import { appEnv } from '../env'
import type { ApiRequestOptions } from './dedupe'
import { getParsedBodyCache } from './hooks/after-response'
import { AppError } from '@/errors'

function parseBasePath(baseUrl: string): string {
  if (!baseUrl) return ''
  let path = baseUrl
  if (baseUrl.startsWith('http://') || baseUrl.startsWith('https://')) {
    try {
      path = new URL(baseUrl).pathname
    } catch {
      path = baseUrl
    }
  }
  const normalized = `/${path}`.replace(/\/+/g, '/').replace(/\/+$/, '')
  return normalized === '/' ? '' : normalized
}

const DEFAULT_BASE_PATH = parseBasePath(appEnv.apiBaseUrl)

/**
 * 移除 API 基础路径并归一化重复斜杠，避免白名单匹配受部署前缀或相对前缀影响。
 *
 * @param pathname - 请求 URL 的路径部分
 * @param baseUrl - 可选自定义 API 基础路径（默认读取 appEnv.apiBaseUrl）
 * @returns 移除 API 基础路径后的归一化路径
 */
export function normalizeApiPath(pathname: string, baseUrl?: string) {
  const collapsed = `/${pathname}`.replace(/\/+/g, '/')
  const basePath =
    baseUrl !== undefined ? parseBasePath(baseUrl) : DEFAULT_BASE_PATH
  if (!basePath) return collapsed
  if (collapsed === basePath) return '/'
  if (!collapsed.startsWith(`${basePath}/`)) return collapsed
  return collapsed.slice(basePath.length)
}

/**
 * 判断请求 URL 是否匹配认证白名单。匹配完整路径或其子路径，避免路径前缀误匹配。
 *
 * @param url - 请求的完整 URL
 * @param baseUrl - 可选自定义 API 基础路径
 * @returns 命中白名单返回 true，否则返回 false
 */
export function isWhiteListed(url: string, baseUrl?: string) {
  const { pathname } = new URL(url, 'http://localhost')
  const normalizedPath = normalizeApiPath(pathname, baseUrl)
  return AUTH_WHITE_LIST.some(
    (path) => normalizedPath === path || normalizedPath.startsWith(`${path}/`)
  )
}

export async function parseApiResponse<T>(
  response: Response,
  responseType: NonNullable<ApiRequestOptions['responseType']> = 'json'
): Promise<T> {
  if (responseType === 'response') return response as T
  if (responseType === 'stream') return response.body as T
  if (responseType === 'arrayBuffer') return (await response.arrayBuffer()) as T
  if (responseType === 'blob') return (await response.blob()) as T
  if (responseType === 'formData') return (await response.formData()) as T
  if (responseType === 'text') return (await response.text()) as T
  const contentLength = response.headers.get('content-length')
  if ([204, 205].includes(response.status) || contentLength === '0') {
    return undefined as T
  }
  const cached = getParsedBodyCache(response)
  if (cached !== undefined) {
    // 业务码校验已通过 clone() 读取并缓存，主动释放原 tee 流避免常驻内存
    void response.body?.cancel?.().catch(() => {})
    return cached as T
  }
  const text = await response.text()
  if (!text) return undefined as T
  try {
    return JSON.parse(text) as T
  } catch {
    throw new AppError('响应数据解析失败,请检查接口返回格式')
  }
}

export function getToken() {
  if (typeof localStorage === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string) {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(TOKEN_KEY, token)
  resetSessionExpiredNotification()
}

export function removeToken() {
  if (typeof localStorage === 'undefined') return
  localStorage.removeItem(TOKEN_KEY)
}
