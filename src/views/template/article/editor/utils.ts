import { Sanitizer } from 'neosanitize'
import type { EditorDocument, OutlineItem } from './types'
import { SANITIZE_CONFIG } from './data'

const ALLOWED_URL_PROTOCOL_RE = /^(?:https?|mailto|tel|ftp|ftps):/i
const URL_SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i
const RASTER_DATA_IMAGE_RE = /^data:image\/(?!svg)/i

function isAllowedUrl(attrName: string, value: string): boolean {
  let start = 0
  while (start < value.length && value.charCodeAt(start) <= 32) start++
  const normalized = value.slice(start).replace(/\s+/g, '')
  if (!normalized || !URL_SCHEME_RE.test(normalized)) return true
  if (ALLOWED_URL_PROTOCOL_RE.test(normalized)) return true
  return attrName === 'src' && RASTER_DATA_IMAGE_RE.test(normalized)
}

const htmlSanitizer = Sanitizer.builder()
  .allow(SANITIZE_CONFIG.allowedTags)
  .allow('*', SANITIZE_CONFIG.allowedAttrs)
  .transformAttribute(({ name, value }) => {
    if ((name === 'href' || name === 'src') && !isAllowedUrl(name, value)) {
      return null
    }
    return undefined
  })
  .build()

export function formatDateTime(date = new Date()): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(date)
    .replace(/\//g, '-')
}

export function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h1|h2|h3|li|blockquote|pre)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function htmlToMarkdown(html: string): string {
  return html
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n')
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
    .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
    .replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gis, '> $1\n\n')
    .replace(/<li[^>]*><p>(.*?)<\/p><\/li>/gi, '- $1\n')
    .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
    .replace(/<\/ul>|<\/ol>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function buildSummary(html: string): string {
  const text = htmlToText(html)
  return text
    ? `${text.slice(0, 48)}${text.length > 48 ? '...' : ''}`
    : '暂无摘要'
}

export function extractOutline(html: string): OutlineItem[] {
  return Array.from(html.matchAll(/<h([1-3])[^>]*>(.*?)<\/h\1>/gi)).map(
    (match, index) => ({
      id: `${match[1]}-${index}`,
      level: Number(match[1]),
      text: htmlToText(match[2] ?? ''),
    })
  )
}

export function sanitizeHtml(html: string): string {
  if (typeof html !== 'string' || !html) return ''
  return htmlSanitizer.sanitize(html)
}

export function normalizeImportedContent(value: string): string {
  const text = value.trim()
  if (!text) return ''
  if (/<[a-z][\s\S]*>/i.test(text)) return text
  return text
    .split(/\n{2,}/)
    .map(
      (paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`
    )
    .join('')
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function sanitizeFilename(value: string): string {
  return (
    value
      .trim()
      .replace(/[\\/:*?"<>|]/g, '-')
      .slice(0, 60) || 'document'
  )
}

export function buildExportHtml(
  document: EditorDocument,
  content: string
): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(document.title)}</title>
</head>
<body>
${content}
</body>
</html>`
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
