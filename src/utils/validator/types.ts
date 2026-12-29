import type { RuleObject } from 'antdv-next'

/**
 * antdv-next 表单自定义校验函数
 */
export type Validator = (
  rule: RuleObject,
  value: unknown
) => Promise<void> | void
