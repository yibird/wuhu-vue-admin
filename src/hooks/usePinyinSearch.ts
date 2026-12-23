import {
  computed,
  onScopeDispose,
  readonly,
  shallowRef,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue'
import {
  PINYIN_SCORE_OFFSET,
  getSearchMatch,
  getSearchTextSegments,
  isPinyinMatchLoaded,
  loadPinyinMatch,
  matchesOption,
  normalizeSearchKeyword,
  onPinyinMatchLoaded,
  type PinyinSearchOptions,
  type SearchMatch,
  type SearchTextSegment,
  type SearchValue,
} from '@/utils/search'

const SECONDARY_FIELD_SCORE_OFFSET = PINYIN_SCORE_OFFSET * 2

/**
 * 单条拼音搜索结果
 */
export interface PinyinSearchResult<T> {
  /**
   * @desc 原始数据项
   */
  item: T

  /**
   * @desc 在源列表中的原始下标
   */
  index: number

  /**
   * @desc 匹配得分，越小优先级越高
   */
  score: number

  /**
   * @desc 主字段匹配信息（空关键词或由补充字段命中时为 null）
   */
  match: SearchMatch | null

  /**
   * @desc 主字段高亮分段
   */
  segments: SearchTextSegment[]
}

/**
 * 列表模式的拼音搜索选项
 */
export interface UsePinyinSearchListOptions<T> {
  /**
   * @desc 待搜索的数据列表
   */
  items: MaybeRefOrGetter<readonly T[]>

  /**
   * @desc 外部受控搜索关键词；不传时由 Hook 内部维护
   */
  keyword?: MaybeRefOrGetter<string>

  /**
   * @desc 提取待匹配文本：返回字符串时作为主字段；返回数组时首项为主字段（用于高亮），其余项作为补充匹配字段
   */
  getText: (item: T) => string | readonly SearchValue[]

  /**
   * @desc 关键词为空时是否返回完整列表
   * @default true
   */
  returnAllWhenEmpty?: boolean

  /**
   * @desc 返回结果的最大条数，不传时不截断
   */
  limit?: number

  /**
   * @desc 初始化时是否立即预加载 pinyin-pro
   * @default false
   */
  preload?: boolean

  /**
   * @desc pinyin-pro 匹配配置
   */
  matchOptions?: PinyinSearchOptions
}

/**
 * 纯工具模式配置（适用于 a-select / a-tree-select 的 filterOption 场景）
 */
export interface UsePinyinSearchHelperOptions {
  /**
   * @desc 初始化时是否立即预加载 pinyin-pro
   * @default false
   */
  preload?: boolean

  /**
   * @desc pinyin-pro 匹配配置
   */
  matchOptions?: PinyinSearchOptions
}

export interface UsePinyinSearchHelperReturn {
  /**
   * @desc pinyin-pro 是否已就绪
   */
  isReady: Readonly<ShallowRef<boolean>>

  /**
   * @desc 预热 pinyin-pro，供输入框聚焦或下拉展开时调用
   */
  preload: () => Promise<void>

  /**
   * @desc 校验单段文本是否命中关键词（支持直接文本与拼音）
   */
  matchText: (text: string, inputValue: string) => SearchMatch | null

  /**
   * @desc 校验多字段是否命中关键词，可直接用于 a-select / a-tree-select 的 filterOption
   */
  matchValues: (inputValue: string, ...values: SearchValue[]) => boolean

  /**
   * @desc 生成文本高亮分段
   */
  highlight: (text: string, inputValue: string) => SearchTextSegment[]
}

export interface UsePinyinSearchListReturn<
  T,
> extends UsePinyinSearchHelperReturn {
  /**
   * @desc 内部关键词 ref（未传入外部 keyword 时可直接 v-model 绑定）
   */
  keyword: ShallowRef<string>

  /**
   * @desc 归一化后的当前关键词
   */
  normalizedKeyword: ComputedRef<string>

  /**
   * @desc 过滤并按相关度排序后的搜索结果
   */
  results: ComputedRef<PinyinSearchResult<T>[]>

  /**
   * @desc 截断前的命中总数
   */
  total: ComputedRef<number>

  /**
   * @desc 按当前 getText 规则校验单项是否命中
   */
  matchItem: (item: T, inputValue?: string) => boolean
}

function normalizeFields(raw: string | readonly SearchValue[]): {
  primary: string
  secondary: string[]
} {
  if (typeof raw === 'string') {
    return { primary: raw, secondary: [] }
  }
  const fields = raw.map((v) => (v == null ? '' : String(v)))
  return {
    primary: fields[0] ?? '',
    secondary: fields.slice(1).filter(Boolean),
  }
}

/**
 * 通用拼音搜索 Composable（基于 pinyin-pro，支持按需懒加载与加载完成后自动重算）
 *
 * 支持两种用法：
 * 1. 列表搜索模式：传入 `{ items, keyword?, getText }`，获得响应式的 `results` / `total` / `segments`；
 * 2. 选择器过滤模式：无参或仅传 `{ preload?, matchOptions? }`，获得 `preload` / `matchValues` / `highlight`。
 */
export function usePinyinSearch<T>(
  options: UsePinyinSearchListOptions<T>
): UsePinyinSearchListReturn<T>
export function usePinyinSearch(
  options?: UsePinyinSearchHelperOptions
): UsePinyinSearchHelperReturn
export function usePinyinSearch<T>(
  options?: UsePinyinSearchListOptions<T> | UsePinyinSearchHelperOptions
): UsePinyinSearchListReturn<T> | UsePinyinSearchHelperReturn {
  const isReady = shallowRef(isPinyinMatchLoaded())
  const matchOptions = options?.matchOptions

  const unsubscribe = onPinyinMatchLoaded(() => {
    isReady.value = true
  })
  onScopeDispose(unsubscribe)

  const preload = async () => {
    await loadPinyinMatch()
    isReady.value = true
  }

  if (options?.preload) {
    void preload().catch(() => {})
  }

  const matchText = (text: string, inputValue: string) => {
    // 读取 isReady 以建立响应式依赖，pinyin-pro 懒加载完成后自动触发依赖此函数的 computed 重算
    void isReady.value
    return getSearchMatch(text, inputValue, matchOptions)
  }

  const matchValues = (inputValue: string, ...values: SearchValue[]) => {
    void isReady.value
    if (!matchOptions) return matchesOption(inputValue, ...values)
    const normalized = normalizeSearchKeyword(inputValue)
    if (!normalized) return true
    const text = values
      .filter((v): v is string | number => v != null && v !== '')
      .map(String)
      .join(' ')
    return Boolean(getSearchMatch(text, normalized, matchOptions))
  }

  const highlight = (text: string, inputValue: string) => {
    const match = matchText(text, inputValue)
    return getSearchTextSegments(text, match)
  }

  const helper: UsePinyinSearchHelperReturn = {
    isReady: readonly(isReady),
    preload,
    matchText,
    matchValues,
    highlight,
  }

  if (!options || !('items' in options)) {
    return helper
  }

  const internalKeyword = shallowRef('')
  const normalizedKeyword = computed(() =>
    normalizeSearchKeyword(
      options.keyword !== undefined
        ? toValue(options.keyword)
        : internalKeyword.value
    )
  )

  const returnAllWhenEmpty = options.returnAllWhenEmpty ?? true

  const allResults = computed<PinyinSearchResult<T>[]>(() => {
    // 订阅拼音库就绪态，确保首个关键词在 pinyin-pro 加载完后自动出现拼音命中
    void isReady.value
    const list = toValue(options.items)
    const keyword = normalizedKeyword.value

    if (!keyword) {
      if (!returnAllWhenEmpty) return []
      return list.map((item, index) => {
        const { primary } = normalizeFields(options.getText(item))
        return {
          item,
          index,
          score: index,
          match: null,
          segments: getSearchTextSegments(primary),
        }
      })
    }

    const matched: PinyinSearchResult<T>[] = []
    list.forEach((item, index) => {
      const { primary, secondary } = normalizeFields(options.getText(item))
      const primaryMatch = primary
        ? getSearchMatch(primary, keyword, matchOptions)
        : null

      if (primaryMatch) {
        matched.push({
          item,
          index,
          score: primaryMatch.score,
          match: primaryMatch,
          segments: getSearchTextSegments(primary, primaryMatch),
        })
        return
      }

      for (const field of secondary) {
        const secondaryMatch = getSearchMatch(field, keyword, matchOptions)
        if (secondaryMatch) {
          matched.push({
            item,
            index,
            score: SECONDARY_FIELD_SCORE_OFFSET + secondaryMatch.score,
            match: null,
            segments: getSearchTextSegments(primary),
          })
          return
        }
      }
    })

    return matched.sort((a, b) => a.score - b.score || a.index - b.index)
  })

  const total = computed(() => allResults.value.length)
  const results = computed(() =>
    options.limit !== undefined
      ? allResults.value.slice(0, options.limit)
      : allResults.value
  )

  const matchItem = (item: T, inputValue?: string) => {
    const kw =
      inputValue !== undefined
        ? normalizeSearchKeyword(inputValue)
        : normalizedKeyword.value
    if (!kw) return true
    const { primary, secondary } = normalizeFields(options.getText(item))
    return matchValues(kw, primary, ...secondary)
  }

  return {
    ...helper,
    keyword: internalKeyword,
    normalizedKeyword,
    results,
    total,
    matchItem,
  }
}
