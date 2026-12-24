import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import { cloneDeep } from 'es-toolkit/object/cloneDeep'
import type { Dayjs } from 'dayjs'
import type {
  FormOptionItem,
  FormValidationPreset,
} from '@/components/approval-designer'
import type { ValidationPresetMeta } from './types'

dayjs.extend(customParseFormat)

/**
 * 级联选择器树节点
 */
export interface CascaderTreeNode {
  /**
   * @desc 节点展示名称
   */
  label: string
  /**
   * @desc 节点存储值
   */
  value: string
  /**
   * @desc 子级节点列表
   */
  children?: CascaderTreeNode[]
}

export const VALIDATION_PRESETS: readonly ValidationPresetMeta[] = [
  {
    value: 'email',
    label: '电子邮箱',
    regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: '请输入正确的邮箱地址',
  },
  {
    value: 'phone',
    label: '中国大陆手机号',
    regex: /^1[3-9]\d{9}$/,
    message: '请输入正确的 11 位手机号码',
  },
  {
    value: 'url',
    label: '网页链接 (HTTP/HTTPS)',
    regex: /^https?:\/\/[^\s/$.?#].[^\s]*$/i,
    message: '请输入以 http:// 或 https:// 开头的有效链接',
  },
  {
    value: 'idcard',
    label: '居民身份证号',
    regex:
      /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/,
    message: '请输入正确的 18 位身份证号码',
  },
  {
    value: 'creditCode',
    label: '统一社会信用代码',
    regex: /^[0-9A-HJ-NPQRTUWXY]{2}\d{6}[0-9A-HJ-NPQRTUWXY]{10}$/,
    message: '请输入正确的 18 位统一社会信用代码',
  },
] as const

export const VALIDATION_PRESET_MAP = new Map<
  FormValidationPreset,
  ValidationPresetMeta
>(VALIDATION_PRESETS.map((item) => [item.value, item]))

export const DEFAULT_OPTIONS: FormOptionItem[] = [
  { label: '选项一', value: 'option_1' },
  { label: '选项二', value: 'option_2' },
]

export const DEMO_USERS: readonly FormOptionItem[] = [
  { label: '张敏 / 销售一部', value: '张敏' },
  { label: '李航 / 财务部', value: '李航' },
  { label: '王珂 / 行政部', value: '王珂' },
  { label: '赵宁 / 总经办', value: '赵宁' },
]

export const DEMO_DEPARTMENTS: readonly FormOptionItem[] = [
  { label: '研发中心', value: '研发中心' },
  { label: '产品设计部', value: '产品设计部' },
  { label: '财务部', value: '财务部' },
  { label: '行政人事部', value: '行政人事部' },
  { label: '市场营销部', value: '市场营销部' },
]

/**
 * 生成不可变节点 ID
 */
export function createFormNodeId(prefix = 'node'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

/**
 * 克隆控件默认 props，避免多个字段共享引用
 */
export function cloneComponentProps(
  source: Record<string, unknown>
): Record<string, unknown> {
  return cloneDeep(source)
}

/**
 * 归一化选项列表，过滤非法项并补齐 label / value
 */
export function normalizeOptions(raw: unknown): FormOptionItem[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item, index): FormOptionItem | null => {
      if (!item || typeof item !== 'object') return null
      const record = item as Record<string, unknown>
      const label = String(record.label ?? record.value ?? `选项${index + 1}`)
      const value = String(
        record.value ?? record.label ?? `option_${index + 1}`
      )
      return { label, value }
    })
    .filter((item): item is FormOptionItem => item !== null)
}

/**
 * 将以 "/" 分隔的选项路径构造成多级级联树
 */
export function buildCascaderTree(
  options: readonly FormOptionItem[]
): CascaderTreeNode[] {
  const roots: CascaderTreeNode[] = []

  for (const opt of options) {
    const labelParts = opt.label
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean)
    const valueParts = opt.value
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean)

    const depth = Math.max(labelParts.length, 1)
    let siblings = roots

    for (let i = 0; i < depth; i += 1) {
      const segLabel = labelParts[i] ?? opt.label
      const segValue =
        valueParts.length === depth
          ? valueParts[i]
          : depth === 1
            ? opt.value
            : segLabel

      let existing = siblings.find((item) => item.value === segValue)
      if (!existing) {
        existing = { label: segLabel, value: segValue }
        siblings.push(existing)
      }
      if (i < depth - 1) {
        if (!existing.children) existing.children = []
        siblings = existing.children
      }
    }
  }

  return roots
}

/**
 * 按指定格式将字符串解析为 Dayjs 实例
 */
export function toDayjsValue(val: unknown, fmt: string): Dayjs | undefined {
  if (typeof val !== 'string' || !val) return undefined
  const parsed = dayjs(val, fmt)
  return parsed.isValid() ? parsed : undefined
}

/**
 * 按指定格式将日期区间数组解析为 Dayjs 元组
 */
export function toDayjsRangeValue(
  val: unknown,
  fmt: string
): [Dayjs, Dayjs] | undefined {
  if (!Array.isArray(val) || val.length !== 2) return undefined
  const start = toDayjsValue(val[0], fmt)
  const end = toDayjsValue(val[1], fmt)
  return start && end ? [start, end] : undefined
}
