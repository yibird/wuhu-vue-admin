import type { Message } from '../components/types'

/**
 * 文本消息的结构化分段，避免使用 v-html 拼接 HTML
 */
export type TextMessageBlock =
  | { type: 'code-block'; language: string; code: string }
  | { type: 'inline'; tokens: TextInlineToken[] }

export type TextInlineToken =
  | { type: 'text'; value: string }
  | { type: 'highlight'; value: string }
  | { type: 'url'; value: string; href: string }
  | { type: 'mention'; value: string }
  | { type: 'code'; value: string }

/**
 * 将消息转换为会话列表、引用回复和转发摘要文案
 */
export function getMessageSummary(
  message: Pick<
    Message,
    'type' | 'content' | 'recalled' | 'fileInfo' | 'forwardInfo'
  >
) {
  if (message.recalled) return '你撤回了一条消息'

  switch (message.type) {
    case 'text':
    case 'emoji':
    case 'system':
      return message.content
    case 'image':
      return '[图片]'
    case 'voice': {
      const secs = Number.parseInt(message.content, 10)
      return Number.isFinite(secs) && secs > 0 ? `[语音 ${secs}"]` : '[语音]'
    }
    case 'file':
      return `[文件] ${message.fileInfo?.name || message.content}`
    case 'forward':
      return `[聊天记录] ${message.forwardInfo?.title || message.content}`
    default:
      return message.content || '[消息]'
  }
}

/**
 * 格式化文件体积
 */
export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`
  const mb = kb / 1024
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`
  return `${(mb / 1024).toFixed(2)} GB`
}

/**
 * 提取文件扩展名（小写，不含点号）
 */
export function extractFileExtension(fileName: string): string {
  const clean = fileName.split('/').at(-1) ?? fileName
  const dotIndex = clean.lastIndexOf('.')
  if (dotIndex <= 0 || dotIndex === clean.length - 1) return ''
  return clean.slice(dotIndex + 1).toLowerCase()
}

/**
 * 生成当前时分格式（HH:mm）
 */
export function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

const FENCED_CODE_RE = /```([\w-]*)\n?([\s\S]*?)```/g
const INLINE_TOKEN_RE =
  /(https?:\/\/[^\s<>"'`\u4e00-\u9fa5，。！？；：、（）【】《》]+|@[\u4e00-\u9fa5\w-]+|`[^`\n]+`)/g
const TRAILING_URL_PUNCT_RE = /[.,!?;:)\]]+$/

/**
 * 将文本消息解析为代码块与行内段落（链接、@提及、行内代码、搜索关键词高亮）
 */
export function parseTextMessageBlocks(
  content: string,
  highlightKeyword = ''
): TextMessageBlock[] {
  const blocks: TextMessageBlock[] = []
  let lastIndex = 0
  const keyword = highlightKeyword.trim()

  for (const match of content.matchAll(FENCED_CODE_RE)) {
    const start = match.index ?? 0
    if (start > lastIndex) {
      const plain = content.slice(lastIndex, start).replace(/\n$/, '')
      if (plain) {
        blocks.push({
          type: 'inline',
          tokens: parseInlineTokens(plain, keyword),
        })
      }
    }
    blocks.push({
      type: 'code-block',
      language: match[1] || 'text',
      code: (match[2] ?? '').replace(/\n$/, ''),
    })
    lastIndex = start + match[0].length
  }

  if (lastIndex < content.length) {
    const remaining = content.slice(lastIndex).replace(/^\n/, '')
    if (remaining || blocks.length === 0) {
      blocks.push({
        type: 'inline',
        tokens: parseInlineTokens(remaining, keyword),
      })
    }
  }

  return blocks
}

function parseInlineTokens(text: string, keyword: string): TextInlineToken[] {
  const tokens: TextInlineToken[] = []
  let lastIndex = 0

  for (const match of text.matchAll(INLINE_TOKEN_RE)) {
    const start = match.index ?? 0
    if (start > lastIndex) {
      pushHighlightedPlainText(tokens, text.slice(lastIndex, start), keyword)
    }

    const raw = match[0]
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      const cleaned = raw.replace(TRAILING_URL_PUNCT_RE, '')
      const trailing = raw.slice(cleaned.length)
      tokens.push({ type: 'url', value: cleaned, href: cleaned })
      if (trailing) pushHighlightedPlainText(tokens, trailing, keyword)
    } else if (raw.startsWith('@')) {
      const prevChar = start > 0 ? text[start - 1] : ''
      if (prevChar && /[A-Za-z0-9._-]/.test(prevChar)) {
        pushHighlightedPlainText(tokens, raw, keyword)
      } else {
        tokens.push({ type: 'mention', value: raw })
      }
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) })
    } else {
      pushHighlightedPlainText(tokens, raw, keyword)
    }

    lastIndex = start + raw.length
  }

  if (lastIndex < text.length) {
    pushHighlightedPlainText(tokens, text.slice(lastIndex), keyword)
  }

  return tokens
}

function pushHighlightedPlainText(
  tokens: TextInlineToken[],
  segment: string,
  keyword: string
) {
  if (!segment) return
  if (!keyword) {
    tokens.push({ type: 'text', value: segment })
    return
  }

  const lowerSegment = segment.toLowerCase()
  const lowerKeyword = keyword.toLowerCase()
  let cursor = 0

  while (cursor < segment.length) {
    const found = lowerSegment.indexOf(lowerKeyword, cursor)
    if (found < 0) {
      tokens.push({ type: 'text', value: segment.slice(cursor) })
      break
    }
    if (found > cursor) {
      tokens.push({ type: 'text', value: segment.slice(cursor, found) })
    }
    tokens.push({
      type: 'highlight',
      value: segment.slice(found, found + keyword.length),
    })
    cursor = found + keyword.length
  }
}
