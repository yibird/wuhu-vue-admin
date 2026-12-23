type PinyinProModule = typeof import('pinyin-pro')
type PinyinProMatch = PinyinProModule['match']

/**
 * pinyin-pro 匹配能力的按需加载状态
 *
 * pinyin-pro 内置完整词典，而只有「纯字母关键词 + 中文文本」分支才会用到；
 * 保留按需动态导入避免进入首屏入口 chunk，并在加载完成后通知订阅者（如 usePinyinSearch）触发重算。
 */
let pinyinMatchFn: PinyinProMatch | undefined
let pinyinMatchLoading: Promise<void> | undefined
const loadedListeners = new Set<() => void>()

/**
 * 判断拼音匹配库是否已加载完成
 */
export function isPinyinMatchLoaded() {
  return Boolean(pinyinMatchFn)
}

/**
 * 订阅拼音匹配库加载完成事件，返回取消订阅函数
 */
export function onPinyinMatchLoaded(listener: () => void) {
  if (pinyinMatchFn) {
    listener()
    return () => {}
  }
  loadedListeners.add(listener)
  return () => {
    loadedListeners.delete(listener)
  }
}

/**
 * 预加载 pinyin-pro 拼音匹配库，供搜索类入口在用户输入前预热
 * @returns 加载完成后的 Promise，重复调用复用同一次请求
 */
export function loadPinyinMatch() {
  if (pinyinMatchFn) return Promise.resolve()

  pinyinMatchLoading ??= import('pinyin-pro')
    .then((module) => {
      pinyinMatchFn = module.match
      for (const listener of loadedListeners) {
        listener()
      }
      loadedListeners.clear()
    })
    .catch((error) => {
      pinyinMatchLoading = undefined
      throw error
    })

  return pinyinMatchLoading
}

export type SearchValue = string | number | null | undefined

const chineseTextPattern = /[\u3400-\u9fff]/
const pinyinKeywordPattern = /^[a-z\s]+$/

/** 拼音匹配的排序基准分，保证拼音命中排在直接文本命中之后 */
export const PINYIN_SCORE_OFFSET = 1000

export type SearchMatchSource = 'text' | 'pinyin'

/**
 * 拼音匹配配置项
 */
export interface PinyinSearchOptions {
  /**
   * @desc 是否要求匹配的汉字下标连续
   * @default true
   */
  continuous?: boolean

  /**
   * @desc 每个汉字的拼音匹配精度
   * @default 'start'
   */
  precision?: 'first' | 'start' | 'every' | 'any'

  /**
   * @desc 是否将 ü 视为 v 进行匹配
   * @default true
   */
  v?: boolean
}

export interface SearchMatch {
  end: number
  score: number
  source: SearchMatchSource
  start: number
  /**
   * @desc 命中的精确字符下标列表（支持连续与非连续高亮）
   */
  indices?: number[]
}

export interface SearchTextSegment {
  matched: boolean
  text: string
}

export function normalizeSearchKeyword(inputValue: string) {
  return inputValue.trim().toLowerCase()
}

/**
 * 计算拼音匹配的排序分
 * @param start 匹配起始下标
 * @param end 匹配结束下标（含）
 * @param offset 排序基准分，用于区分不同匹配层级
 */
export function getPinyinMatchScore(
  start: number,
  end: number,
  offset: number
) {
  return offset + start * 10 + end - start
}

/**
 * 在文本中查找首个直接文本匹配或拼音匹配（基于 pinyin-pro）
 */
export function getSearchMatch(
  text: string,
  inputValue: string,
  options: PinyinSearchOptions = {}
): SearchMatch | null {
  const keyword = normalizeSearchKeyword(inputValue)
  if (!keyword) return null

  const normalizedText = text.toLowerCase()
  const directIndex = normalizedText.indexOf(keyword)
  if (directIndex !== -1) {
    return {
      start: directIndex,
      end: directIndex + keyword.length - 1,
      score: directIndex,
      source: 'text',
    }
  }

  if (!pinyinKeywordPattern.test(keyword) || !chineseTextPattern.test(text)) {
    return null
  }

  // 仅当走到中文拼音分支时才按需加载 pinyin-pro
  if (!pinyinMatchFn) {
    void loadPinyinMatch().catch(() => {})
    return null
  }

  const indices = pinyinMatchFn(text, keyword, {
    continuous: options.continuous ?? true,
    precision: options.precision ?? 'start',
    space: 'ignore',
    insensitive: true,
    v: options.v ?? true,
  })
  if (!indices || indices.length === 0) return null

  const start = indices[0]!
  const end = indices[indices.length - 1]!
  return {
    start,
    end,
    indices,
    score: getPinyinMatchScore(start, end, PINYIN_SCORE_OFFSET),
    source: 'pinyin',
  }
}

export function matchesOption(
  inputValue: string,
  ...values: SearchValue[]
): boolean {
  const keyword = normalizeSearchKeyword(inputValue)
  if (!keyword) return true

  const text = values
    .filter((value): value is string | number => value != null && value !== '')
    .map(String)
    .join(' ')

  return Boolean(getSearchMatch(text, keyword))
}

export function getSearchTextSegments(
  text: string,
  match?: Pick<SearchMatch, 'end' | 'start' | 'indices'> | null
): SearchTextSegment[] {
  if (!match) return [{ text, matched: false }]

  if (match.indices && match.indices.length > 0) {
    const matchedSet = new Set(match.indices)
    const segments: SearchTextSegment[] = []
    let cursor = 0

    while (cursor < text.length) {
      const isMatched = matchedSet.has(cursor)
      let next = cursor + 1
      while (next < text.length && matchedSet.has(next) === isMatched) {
        next += 1
      }
      segments.push({
        text: text.slice(cursor, next),
        matched: isMatched,
      })
      cursor = next
    }
    return segments
  }

  const segments: SearchTextSegment[] = []
  if (match.start > 0) {
    segments.push({ text: text.slice(0, match.start), matched: false })
  }

  segments.push({
    text: text.slice(match.start, match.end + 1),
    matched: true,
  })

  if (match.end < text.length - 1) {
    segments.push({ text: text.slice(match.end + 1), matched: false })
  }

  return segments
}
