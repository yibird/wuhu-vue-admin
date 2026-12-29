import { isString } from '../is'
import type { Validator } from './types'

/**
 * 验证码校验配置
 */
export interface ValidateCodeOptions {
  /**
   * @desc 校验失败时的错误提示
   */
  message: string

  /**
   * @desc 期望的验证码长度
   * @default 6
   */
  count?: number
}

/**
 * 创建验证码表单校验函数（支持字符串或字符数组）
 *
 * @param options 校验配置
 */
export function validateCode({
  message,
  count = 6,
}: ValidateCodeOptions): Validator {
  return async (_rule, value) => {
    if ((!isString(value) && !Array.isArray(value)) || value.length === 0) {
      return Promise.reject(new Error(message))
    }
    const values = Array.isArray(value) ? value : value.split('')
    const hasEmpty = values.some(
      (item) => !isString(item) || item.trim() === ''
    )
    if (hasEmpty) {
      return Promise.reject(new Error(message))
    }
    if (value.length < count) {
      return Promise.reject(new Error(message))
    }
    return Promise.resolve()
  }
}
