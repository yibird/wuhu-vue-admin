const EXTERNAL_SCHEME_PATH_RE = /^\/https?:/i
const LOGIN_PATH_RE = /^\/login(?:[/?#]|$)/i

export function getSafeRedirect(value: unknown, fallback = '/'): string {
  if (typeof value !== 'string') return fallback
  const redirect = value.trim()
  if (
    !redirect.startsWith('/') ||
    redirect.startsWith('//') ||
    redirect.includes('\\') ||
    /[\r\n\0]/.test(redirect) ||
    EXTERNAL_SCHEME_PATH_RE.test(redirect) ||
    LOGIN_PATH_RE.test(redirect)
  ) {
    return fallback
  }
  return redirect
}
