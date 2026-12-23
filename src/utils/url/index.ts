/**
 * 判断字符串是否为 URL（http/https 协议）
 */
export function isUrl(path?: string) {
  if (!path) return false
  return /^https?:\/\//.test(path)
}

export interface TrustedUrlOptions {
  allowedOrigins?: readonly string[]
  baseUrl?: string
}

const RESOURCE_PROTOCOLS = new Set(['blob:', 'http:', 'https:'])
const EXTERNAL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])
// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/

function getBaseUrl(baseUrl?: string) {
  if (baseUrl) return baseUrl
  if (typeof location !== 'undefined') return location.href
  return 'http://localhost/'
}

function parseUrl(value: string, baseUrl?: string) {
  const normalized = value.trim()
  if (!normalized || CONTROL_CHAR_RE.test(normalized)) return null

  try {
    const url = new URL(normalized, baseUrl)
    if (url.username || url.password) return null
    return url
  } catch {
    return null
  }
}

/**
 * 校验外部跳转/链接 URL，仅允许 http/https/mailto/tel 或以单斜杠开头的相对路径
 */
export function resolveSafeExternalUrl(value?: string) {
  if (!value) return null
  const normalized = value.trim()
  if (!normalized || CONTROL_CHAR_RE.test(normalized)) return null

  if (normalized.startsWith('/')) {
    if (normalized.startsWith('//') || normalized.startsWith('/\\')) {
      return null
    }
    const url = parseUrl(normalized, 'http://localhost')
    if (!url || url.origin !== 'http://localhost') return null
    return `${url.pathname}${url.search}${url.hash}`
  }

  const url = parseUrl(normalized)
  if (!url || !EXTERNAL_PROTOCOLS.has(url.protocol)) return null
  return url.href
}

/**
 * 校验可嵌入的第三方网页地址，仅允许 http/https 协议
 */
export function resolveSafeIframeSrc(value?: string) {
  if (!value) return null
  const url = parseUrl(value)
  if (!url || (url.protocol !== 'http:' && url.protocol !== 'https:')) {
    return null
  }
  return url.href
}

/**
 * Resolve a media/download resource URL while rejecting executable protocols.
 */
export function resolveSafeResourceUrl(value?: string, baseUrl?: string) {
  if (!value) return null
  const url = parseUrl(value, getBaseUrl(baseUrl))
  if (!url || !RESOURCE_PROTOCOLS.has(url.protocol)) return null
  return url.href
}

/**
 * Resolve an iframe URL against an explicit origin allowlist.
 * Same-origin URLs are always allowed; non-HTTPS cross-origin URLs are rejected.
 */
export function resolveTrustedIframeUrl(
  value: string | undefined,
  options: TrustedUrlOptions = {}
) {
  if (!value) return null
  const baseUrl = getBaseUrl(options.baseUrl)
  const url = parseUrl(value, baseUrl)
  if (!url || (url.protocol !== 'http:' && url.protocol !== 'https:')) {
    return null
  }

  const baseOrigin = new URL(baseUrl).origin
  if (url.origin === baseOrigin) return url.href
  if (url.protocol !== 'https:') return null

  const allowedOrigins = new Set(
    (options.allowedOrigins ?? []).flatMap((origin) => {
      const parsed = parseUrl(origin, baseUrl)
      return parsed ? [parsed.origin] : []
    })
  )
  return allowedOrigins.has(url.origin) ? url.href : null
}
