import type {
  ApprovalFormSchema,
  FormNodeSchema,
} from '@/components/approval-designer'

type Token =
  | { type: 'number'; value: number }
  | { type: 'field'; name: string }
  | { type: 'ident'; name: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' }
  | { type: 'dot' }

const AGGREGATE_FUNCS = new Set(['SUM', 'AVG', 'MAX', 'MIN', 'COUNT'])
const MATH_FUNCS = new Set(['ROUND', 'ABS'])

function tokenizeFormula(input: string): {
  tokens?: Token[]
  error?: string
} {
  const tokens: Token[] = []
  let i = 0

  while (i < input.length) {
    const ch = input[i]
    if (/\s/.test(ch)) {
      i += 1
      continue
    }

    if (ch === '{') {
      const end = input.indexOf('}', i + 1)
      if (end === -1) return { error: '字段引用缺少闭合的 "}"' }
      const fieldName = input.slice(i + 1, end).trim()
      if (!/^[a-zA-Z_]\w*$/.test(fieldName)) {
        return { error: `无效的字段引用 "{${fieldName}}"` }
      }
      tokens.push({ type: 'field', name: fieldName })
      i = end + 1
      continue
    }

    if (/\d/.test(ch) || (ch === '.' && /\d/.test(input[i + 1] ?? ''))) {
      let end = i
      let dotCount = 0
      while (end < input.length && /[\d.]/.test(input[end])) {
        if (input[end] === '.') dotCount += 1
        end += 1
      }
      if (dotCount > 1) return { error: `无效数字 "${input.slice(i, end)}"` }
      const num = Number(input.slice(i, end))
      if (!Number.isFinite(num)) {
        return { error: `无效数字 "${input.slice(i, end)}"` }
      }
      tokens.push({ type: 'number', value: num })
      i = end
      continue
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let end = i + 1
      while (end < input.length && /\w/.test(input[end])) end += 1
      tokens.push({ type: 'ident', name: input.slice(i, end) })
      i = end
      continue
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'op', value: ch })
      i += 1
      continue
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' })
      i += 1
      continue
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' })
      i += 1
      continue
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' })
      i += 1
      continue
    }
    if (ch === '.') {
      tokens.push({ type: 'dot' })
      i += 1
      continue
    }

    return { error: `公式包含不支持的字符 "${ch}"` }
  }

  return { tokens }
}

interface FormulaEvalContext {
  formData?: Record<string, unknown>
  validFields?: ReadonlySet<string>
  subformColumns?: ReadonlyMap<string, ReadonlySet<string>>
  selfFieldName?: string
  validateOnly?: boolean
}

function toNumeric(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function runFormulaParser(
  tokens: readonly Token[],
  ctx: FormulaEvalContext
): { value?: number; error?: string } {
  let pos = 0

  function peek(): Token | undefined {
    return tokens[pos]
  }

  function consume(): Token {
    const token = tokens[pos]
    pos += 1
    return token
  }

  function parseExpression(): number {
    let left = parseTerm()
    while (true) {
      const next = peek()
      if (next?.type === 'op' && (next.value === '+' || next.value === '-')) {
        consume()
        const right = parseTerm()
        left = next.value === '+' ? left + right : left - right
      } else {
        break
      }
    }
    return left
  }

  function parseTerm(): number {
    let left = parseUnary()
    while (true) {
      const next = peek()
      if (next?.type === 'op' && (next.value === '*' || next.value === '/')) {
        consume()
        const right = parseUnary()
        if (next.value === '*') {
          left *= right
        } else {
          left = right === 0 ? 0 : left / right
        }
      } else {
        break
      }
    }
    return left
  }

  function parseUnary(): number {
    const next = peek()
    if (next?.type === 'op' && (next.value === '+' || next.value === '-')) {
      consume()
      const val = parseUnary()
      return next.value === '-' ? -val : val
    }
    return parsePrimary()
  }

  function parseAggregate(fnName: string): number {
    const first = peek()
    if (first?.type !== 'ident') {
      throw new Error(`${fnName} 函数需要传入明细子表标识`)
    }
    consume()
    const subformName = first.name

    if (fnName === 'COUNT') {
      if (peek()?.type !== 'rparen') {
        throw new Error('COUNT(子表标识) 仅接受一个子表参数')
      }
      consume()
      if (ctx.validateOnly) {
        if (ctx.subformColumns && !ctx.subformColumns.has(subformName)) {
          throw new Error(`未找到明细子表 "${subformName}"`)
        }
        return 0
      }
      const rows = ctx.formData?.[subformName]
      return Array.isArray(rows) ? rows.length : 0
    }

    if (peek()?.type !== 'dot') {
      throw new Error(`${fnName} 函数格式应为 ${fnName}(子表标识.列字段名)`)
    }
    consume()
    const colToken = peek()
    if (colToken?.type !== 'ident') {
      throw new Error(`${fnName} 函数缺少明细列字段名`)
    }
    consume()
    const colName = colToken.name

    if (peek()?.type !== 'rparen') {
      throw new Error(`${fnName} 函数缺少闭合括号 ")"`)
    }
    consume()

    if (ctx.validateOnly) {
      if (ctx.subformColumns) {
        const cols = ctx.subformColumns.get(subformName)
        if (!cols) {
          throw new Error(`未找到明细子表 "${subformName}"`)
        }
        if (!cols.has(colName)) {
          throw new Error(`明细子表 "${subformName}" 中不存在列 "${colName}"`)
        }
      }
      return 0
    }

    const rawRows = ctx.formData?.[subformName]
    const rows = Array.isArray(rawRows)
      ? (rawRows as Record<string, unknown>[])
      : []
    if (rows.length === 0) return 0

    const values = rows.map((row) => toNumeric(row?.[colName]))
    switch (fnName) {
      case 'SUM':
        return values.reduce((acc, v) => acc + v, 0)
      case 'AVG':
        return values.reduce((acc, v) => acc + v, 0) / values.length
      case 'MAX':
        return Math.max(...values)
      case 'MIN':
        return Math.min(...values)
      default:
        return 0
    }
  }

  function parseMathFunc(fnName: string): number {
    const firstVal = parseExpression()
    let secondVal: number | undefined
    if (peek()?.type === 'comma') {
      consume()
      secondVal = parseExpression()
    }
    if (peek()?.type !== 'rparen') {
      throw new Error(`${fnName} 函数缺少闭合括号 ")"`)
    }
    consume()

    if (fnName === 'ABS') {
      if (secondVal !== undefined) {
        throw new Error('ABS(数值) 仅接受 1 个参数')
      }
      return Math.abs(firstVal)
    }

    const digits = Math.max(0, Math.min(6, Math.round(secondVal ?? 2)))
    const factor = 10 ** digits
    return Math.round(firstVal * factor) / factor
  }

  function parsePrimary(): number {
    const token = peek()
    if (!token) throw new Error('公式不完整，缺少运算值')

    if (token.type === 'number') {
      consume()
      return token.value
    }

    if (token.type === 'field') {
      consume()
      if (ctx.validateOnly) {
        if (ctx.selfFieldName && token.name === ctx.selfFieldName) {
          throw new Error(`公式不能引用自身字段 "{${token.name}}"`)
        }
        if (ctx.validFields && !ctx.validFields.has(token.name)) {
          throw new Error(`未找到被引用的字段 "{${token.name}}"`)
        }
        return 0
      }
      return toNumeric(ctx.formData?.[token.name])
    }

    if (token.type === 'ident') {
      consume()
      const upper = token.name.toUpperCase()
      if (peek()?.type !== 'lparen') {
        throw new Error(`字段引用请使用花括号，例如 {${token.name}}`)
      }
      consume()
      if (AGGREGATE_FUNCS.has(upper)) {
        return parseAggregate(upper)
      }
      if (MATH_FUNCS.has(upper)) {
        return parseMathFunc(upper)
      }
      throw new Error(`不支持的函数 "${token.name}"`)
    }

    if (token.type === 'lparen') {
      consume()
      const val = parseExpression()
      if (peek()?.type !== 'rparen') {
        throw new Error('括号未正确闭合')
      }
      consume()
      return val
    }

    throw new Error('公式语法有误，请检查运算符位置')
  }

  try {
    const value = parseExpression()
    if (pos < tokens.length) {
      return { error: '公式末尾存在多余字符，请检查运算符' }
    }
    return { value: Number.isFinite(value) ? value : 0 }
  } catch (err) {
    return { error: err instanceof Error ? err.message : '公式语法有误' }
  }
}

function collectFormulaLookup(formSchema: ApprovalFormSchema) {
  const validFields = new Set<string>()
  const subformColumns = new Map<string, Set<string>>()

  const walk = (nodes: readonly FormNodeSchema[]) => {
    for (const node of nodes) {
      if (node.type === 'section') {
        if (node.children?.length) walk(node.children)
        continue
      }
      if (node.type === 'subform' && node.name) {
        const cols = new Set<string>()
        for (const col of node.children ?? []) {
          if (col.name) cols.add(col.name)
        }
        subformColumns.set(node.name, cols)
        continue
      }
      if (node.name) {
        validFields.add(node.name)
      }
    }
  }
  walk(formSchema.fields)
  return { validFields, subformColumns }
}

/**
 * 校验声明式计算公式的语法与字段/子表引用，返回错误描述或 null
 */
export function validateFormula(
  expression: string,
  formSchema: ApprovalFormSchema,
  selfFieldName?: string
): string | null {
  const trimmed = expression.trim()
  if (!trimmed) return null

  const tokenized = tokenizeFormula(trimmed)
  if (tokenized.error || !tokenized.tokens) {
    return tokenized.error ?? '公式语法有误'
  }
  if (tokenized.tokens.length === 0) return null

  const { validFields, subformColumns } = collectFormulaLookup(formSchema)
  const result = runFormulaParser(tokenized.tokens, {
    validFields,
    subformColumns,
    selfFieldName,
    validateOnly: true,
  })
  return result.error ?? null
}

/**
 * 在纯函数沙箱中执行声明式公式求值（零 eval）
 */
export function evaluateFormula(
  expression: string,
  formData: Record<string, unknown>
): number | null {
  const trimmed = expression.trim()
  if (!trimmed) return null
  const tokenized = tokenizeFormula(trimmed)
  if (tokenized.error || !tokenized.tokens?.length) return null
  const result = runFormulaParser(tokenized.tokens, { formData })
  return typeof result.value === 'number' && Number.isFinite(result.value)
    ? result.value
    : null
}

/**
 * 批量求值表单内所有配置了 formula 的数值/金额字段（支持多轮链式依赖）
 */
export function computeFormulas(
  formSchema: ApprovalFormSchema,
  sourceData: Record<string, unknown>
): Record<string, number> {
  const formulaNodes: FormNodeSchema[] = []
  const walk = (nodes: readonly FormNodeSchema[]) => {
    for (const node of nodes) {
      if (node.type === 'section') {
        if (node.children?.length) walk(node.children)
        continue
      }
      if (
        (node.type === 'number' || node.type === 'money') &&
        node.name &&
        node.formula?.trim()
      ) {
        formulaNodes.push(node)
      }
    }
  }
  walk(formSchema.fields)
  if (formulaNodes.length === 0) return {}

  const working: Record<string, unknown> = { ...sourceData }
  const computedValues: Record<string, number> = {}

  // 最多 3 轮求值，覆盖「明细汇总 -> 税额 -> 含税总额」等链式公式并避免循环死算
  for (let pass = 0; pass < 3; pass += 1) {
    let changed = false
    for (const node of formulaNodes) {
      const raw = evaluateFormula(node.formula!, working)
      if (raw === null) continue
      const precision =
        typeof node.componentProps.precision === 'number'
          ? node.componentProps.precision
          : node.type === 'money'
            ? 2
            : 2
      const factor = 10 ** Math.max(0, Math.min(6, precision))
      const rounded = Math.round(raw * factor) / factor
      if (working[node.name!] !== rounded) {
        working[node.name!] = rounded
        changed = true
      }
      computedValues[node.name!] = rounded
    }
    if (!changed) break
  }

  return computedValues
}

/**
 * 将金额数值转换为标准中文人民币大写（用于财务审批单据展示）
 */
export function numberToChineseCurrency(value: unknown): string {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return ''
  if (Math.abs(num) >= 1e12) return '金额超出大写转换上限'

  const digits = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
  const smallUnits = ['', '拾', '佰', '仟']
  const bigUnits = ['', '万', '亿']

  const isNegative = num < 0
  const cents = Math.round(Math.abs(num) * 100)
  if (cents === 0) return '零元整'

  const integerPart = Math.floor(cents / 100)
  const jiao = Math.floor((cents % 100) / 10)
  const fen = cents % 10

  let intStr = ''
  if (integerPart > 0) {
    const groups: number[] = []
    let remain = integerPart
    while (remain > 0) {
      groups.push(remain % 10000)
      remain = Math.floor(remain / 10000)
    }

    let needZero = false
    let prevEndedZero = false
    for (let g = groups.length - 1; g >= 0; g -= 1) {
      const group = groups[g]
      if (group === 0) {
        if (intStr) needZero = true
        continue
      }
      if (intStr && (needZero || group < 1000 || prevEndedZero)) {
        intStr += '零'
      }
      needZero = false
      prevEndedZero = group % 10 === 0

      let groupStr = ''
      let zeroFlag = false
      const str = String(group)
      for (let idx = 0; idx < str.length; idx += 1) {
        const d = Number(str[idx])
        const unitPos = str.length - 1 - idx
        if (d === 0) {
          zeroFlag = true
        } else {
          if (zeroFlag) {
            groupStr += '零'
            zeroFlag = false
          }
          groupStr += digits[d] + smallUnits[unitPos]
        }
      }
      intStr += groupStr + bigUnits[g]
    }
    intStr += '元'
  }

  let decStr = ''
  if (jiao === 0 && fen === 0) {
    decStr = '整'
  } else {
    if (jiao > 0) {
      decStr += `${digits[jiao]}角`
    } else if (integerPart > 0) {
      decStr += '零'
    }
    if (fen > 0) {
      decStr += `${digits[fen]}分`
    }
  }

  return `${isNegative ? '负' : ''}${intStr}${decStr}`
}
