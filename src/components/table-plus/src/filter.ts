import type {
  TablePlusFilterCondition,
  TablePlusFilterFieldMeta,
  TablePlusFilterFieldType,
  TablePlusFilterLogic,
  TablePlusFilterOperator,
  TablePlusFilterOption,
} from './types'

export interface FilterOperatorOption {
  /**
   * @desc 操作符展示文本
   */
  label: string

  /**
   * @desc 操作符值
   */
  value: TablePlusFilterOperator
}

export const FILTER_OPERATORS_BY_TYPE: Record<
  TablePlusFilterFieldType,
  readonly FilterOperatorOption[]
> = {
  text: [
    { label: '包含', value: 'contains' },
    { label: '不包含', value: 'notContains' },
    { label: '等于', value: 'eq' },
    { label: '不等于', value: 'neq' },
    { label: '开头是', value: 'startsWith' },
    { label: '结尾是', value: 'endsWith' },
    { label: '为空', value: 'empty' },
    { label: '不为空', value: 'notEmpty' },
  ],
  number: [
    { label: '等于', value: 'eq' },
    { label: '不等于', value: 'neq' },
    { label: '大于', value: 'gt' },
    { label: '大于等于', value: 'gte' },
    { label: '小于', value: 'lt' },
    { label: '小于等于', value: 'lte' },
    { label: '为空', value: 'empty' },
    { label: '不为空', value: 'notEmpty' },
  ],
  select: [
    { label: '等于', value: 'eq' },
    { label: '不等于', value: 'neq' },
    { label: '属于', value: 'in' },
    { label: '不属于', value: 'notIn' },
    { label: '为空', value: 'empty' },
    { label: '不为空', value: 'notEmpty' },
  ],
  date: [
    { label: '等于', value: 'eq' },
    { label: '早于', value: 'lt' },
    { label: '晚于', value: 'gt' },
    { label: '为空', value: 'empty' },
    { label: '不为空', value: 'notEmpty' },
  ],
}

const OPERATOR_LABEL_MAP: Record<TablePlusFilterOperator, string> = {
  eq: '等于',
  neq: '不等于',
  contains: '包含',
  notContains: '不包含',
  startsWith: '开头是',
  endsWith: '结尾是',
  gt: '大于',
  gte: '大于等于',
  lt: '小于',
  lte: '小于等于',
  in: '属于',
  notIn: '不属于',
  empty: '为空',
  notEmpty: '不为空',
}

export const MAX_FILTER_CONDITIONS = 10

const ISO_DATE_PREFIX = /^\d{4}-\d{2}-\d{2}(?:[T\s].*)?$/

let conditionSeed = 0

/**
 * 创建一条空白筛选条件
 */
export function createEmptyFilterCondition(): TablePlusFilterCondition {
  conditionSeed += 1
  return {
    id: `tp-filter-${conditionSeed}`,
    field: undefined,
    operator: undefined,
    value: undefined,
    pinned: false,
  }
}

/**
 * 为首个尚未使用的字段创建默认筛选条件（若无可用字段则返回空白条件）
 */
export function createNextFilterCondition(
  fields: readonly TablePlusFilterFieldMeta[],
  existingConditions: readonly TablePlusFilterCondition[]
): TablePlusFilterCondition {
  const usedFields = new Set(
    existingConditions
      .map((item) => item.field)
      .filter((field): field is string => Boolean(field))
  )
  const nextField = fields.find((field) => !usedFields.has(field.key))
  if (!nextField) return createEmptyFilterCondition()

  return {
    ...createEmptyFilterCondition(),
    field: nextField.key,
    operator: getDefaultOperatorForType(nextField.type),
  }
}

/**
 * 克隆单条筛选条件（深拷贝数组值）
 */
export function cloneFilterCondition(
  condition: TablePlusFilterCondition
): TablePlusFilterCondition {
  return {
    id: condition.id || createEmptyFilterCondition().id,
    field: condition.field,
    operator: condition.operator,
    value: Array.isArray(condition.value)
      ? [...condition.value]
      : condition.value,
    pinned: Boolean(condition.pinned),
  }
}

/**
 * 计算允许添加的最大筛选条件数（不超过可选字段数与上限）
 */
export function getMaxFilterConditionCount(fieldCount: number): number {
  if (fieldCount <= 0) return 0
  return Math.min(fieldCount, MAX_FILTER_CONDITIONS)
}

/**
 * 清洗筛选条件：去重字段、过滤未知列、截断上限并深拷贝值
 */
export function sanitizeFilterConditions(
  conditions: readonly TablePlusFilterCondition[],
  validFieldKeys?: ReadonlySet<string>
): TablePlusFilterCondition[] {
  const seenFields = new Set<string>()
  const result: TablePlusFilterCondition[] = []
  const maxCount = validFieldKeys
    ? getMaxFilterConditionCount(validFieldKeys.size)
    : MAX_FILTER_CONDITIONS

  for (const item of conditions) {
    if (result.length >= maxCount) break
    if (!item.field) continue
    if (validFieldKeys && !validFieldKeys.has(item.field)) continue
    if (seenFields.has(item.field)) continue
    seenFields.add(item.field)
    result.push(cloneFilterCondition(item))
  }

  return result
}

/**
 * 判断是否为无需输入筛选值的一元操作符
 */
export function isUnaryFilterOperator(
  operator: TablePlusFilterOperator | undefined
): boolean {
  return operator === 'empty' || operator === 'notEmpty'
}

/**
 * 判断是否为多选数组值操作符
 */
export function isMultiValueFilterOperator(
  operator: TablePlusFilterOperator | undefined
): boolean {
  return operator === 'in' || operator === 'notIn'
}

/**
 * 获取字段类型对应的默认操作符
 */
export function getDefaultOperatorForType(
  type: TablePlusFilterFieldType
): TablePlusFilterOperator {
  return FILTER_OPERATORS_BY_TYPE[type][0].value
}

/**
 * 获取操作符的可读中文文案
 */
export function getFilterOperatorLabel(
  operator: TablePlusFilterOperator | undefined,
  type?: TablePlusFilterFieldType
): string {
  if (!operator) return ''
  if (type === 'date') {
    if (operator === 'lt') return '早于'
    if (operator === 'gt') return '晚于'
  }
  return OPERATOR_LABEL_MAP[operator]
}

/**
 * 判断条件是否填写完整且可参与筛选
 */
export function isEffectiveFilterCondition(
  condition: TablePlusFilterCondition
): boolean {
  if (!condition.field || !condition.operator) return false
  if (isUnaryFilterOperator(condition.operator)) return true
  if (Array.isArray(condition.value)) return condition.value.length > 0
  return (
    condition.value !== undefined &&
    condition.value !== null &&
    condition.value !== ''
  )
}

/**
 * 按 dataIndex 从行数据读取字段值（支持字符串、数字及嵌套路径数组）
 */
export function getRecordFieldValue(
  record: Record<string, unknown>,
  dataIndex: TablePlusFilterFieldMeta['dataIndex']
): unknown {
  if (dataIndex === undefined || dataIndex === null) return undefined
  if (!Array.isArray(dataIndex)) {
    return record[String(dataIndex)]
  }
  let current: unknown = record
  for (const segment of dataIndex) {
    if (
      current === null ||
      current === undefined ||
      typeof current !== 'object'
    ) {
      return undefined
    }
    current = (current as Record<string, unknown>)[String(segment)]
  }
  return current
}

/**
 * 根据样本数据自动推断列的筛选类型
 */
export function inferFilterFieldType(
  rows: readonly Record<string, unknown>[],
  dataIndex: TablePlusFilterFieldMeta['dataIndex'],
  hasOptions: boolean
): TablePlusFilterFieldType {
  if (hasOptions) return 'select'
  for (const row of rows) {
    const val = getRecordFieldValue(row, dataIndex)
    if (val === undefined || val === null || val === '') continue
    if (typeof val === 'number') return 'number'
    if (typeof val === 'string' && ISO_DATE_PREFIX.test(val.trim())) {
      return 'date'
    }
    return 'text'
  }
  return 'text'
}

/**
 * 从当前数据列中提取去重选项列表（用于未显式传入 filterOptions 的 select 列）
 */
export function collectDistinctFilterOptions(
  rows: readonly Record<string, unknown>[],
  dataIndex: TablePlusFilterFieldMeta['dataIndex']
): TablePlusFilterOption[] {
  const seen = new Set<string | number>()
  const options: TablePlusFilterOption[] = []
  for (const row of rows) {
    const raw = getRecordFieldValue(row, dataIndex)
    if (typeof raw !== 'string' && typeof raw !== 'number') continue
    if (raw === '' || seen.has(raw)) continue
    seen.add(raw)
    options.push({ label: String(raw), value: raw })
  }
  return options
}

function isEmptyCell(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true
  if (Array.isArray(value)) return value.length === 0
  return false
}

function normalizeDateKey(value: unknown): string {
  if (value === undefined || value === null) return ''
  const raw = String(value).trim()
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw)
  return match ? match[1] : raw
}

/**
 * 判断单行记录是否命中某条筛选条件
 */
export function matchesFilterCondition(
  record: Record<string, unknown>,
  condition: TablePlusFilterCondition,
  fieldMeta: TablePlusFilterFieldMeta | undefined
): boolean {
  if (!fieldMeta || !condition.operator) return true

  const cell = getRecordFieldValue(record, fieldMeta.dataIndex)
  const { operator, value } = condition

  if (operator === 'empty') return isEmptyCell(cell)
  if (operator === 'notEmpty') return !isEmptyCell(cell)
  if (isEmptyCell(cell)) return false

  if (fieldMeta.type === 'number') {
    const left = Number(cell)
    const right = Number(value)
    if (Number.isNaN(left) || Number.isNaN(right)) return false
    switch (operator) {
      case 'eq':
        return left === right
      case 'neq':
        return left !== right
      case 'gt':
        return left > right
      case 'gte':
        return left >= right
      case 'lt':
        return left < right
      case 'lte':
        return left <= right
      default:
        return true
    }
  }

  if (fieldMeta.type === 'date') {
    const left = normalizeDateKey(cell)
    const right = normalizeDateKey(value)
    if (!left || !right) return false
    switch (operator) {
      case 'eq':
        return left === right
      case 'lt':
        return left < right
      case 'gt':
        return left > right
      default:
        return true
    }
  }

  if (operator === 'in' || operator === 'notIn') {
    const list = Array.isArray(value)
      ? value.map(String)
      : value !== undefined
        ? [String(value)]
        : []
    const matched = list.includes(String(cell))
    return operator === 'in' ? matched : !matched
  }

  const leftStr = String(cell).toLowerCase()
  const rightStr = String(value ?? '').toLowerCase()
  switch (operator) {
    case 'eq':
      return leftStr === rightStr
    case 'neq':
      return leftStr !== rightStr
    case 'contains':
      return leftStr.includes(rightStr)
    case 'notContains':
      return !leftStr.includes(rightStr)
    case 'startsWith':
      return leftStr.startsWith(rightStr)
    case 'endsWith':
      return leftStr.endsWith(rightStr)
    default:
      return true
  }
}

/**
 * 按高级筛选条件与逻辑组合过滤表格行数据
 */
export function filterTableRows<T extends Record<string, unknown>>(
  rows: readonly T[],
  conditions: readonly TablePlusFilterCondition[],
  logic: TablePlusFilterLogic,
  fieldMap: ReadonlyMap<string, TablePlusFilterFieldMeta>
): T[] {
  const effective = conditions.filter(isEffectiveFilterCondition)
  if (effective.length === 0) return [...rows]

  return rows.filter((row) =>
    logic === 'or'
      ? effective.some((cond) =>
          matchesFilterCondition(row, cond, fieldMap.get(cond.field!))
        )
      : effective.every((cond) =>
          matchesFilterCondition(row, cond, fieldMap.get(cond.field!))
        )
  )
}
