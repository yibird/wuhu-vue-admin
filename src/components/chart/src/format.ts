import dayjs from 'dayjs'

const compactNumberFormatter = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 1,
  notation: 'compact',
})

const currencyFormatter = new Intl.NumberFormat('zh-CN', {
  currency: 'CNY',
  maximumFractionDigits: 0,
  style: 'currency',
})

/**
 * 紧凑数字,例如 12800 -> 1.3万
 */
export function formatCompactNumber(value: number) {
  return compactNumberFormatter.format(value)
}

/**
 * 人民币金额
 */
export function formatCurrency(value: number) {
  return currencyFormatter.format(value)
}

/**
 * 百分比,value 为百分比数值
 */
export function formatPercent(value: number, digits = 1) {
  return `${value.toFixed(digits)}%`
}

/**
 * 日期标签
 *
 * @param value 日期值
 * @param pattern dayjs 格式
 */
export function formatDateLabel(
  value: string | number | Date,
  pattern = 'MM-DD'
) {
  return dayjs(value).format(pattern)
}
