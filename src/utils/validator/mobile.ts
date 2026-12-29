import { isString } from '../is'
import type { Validator } from './types'

const MOBILE_REG = /^1[3456789]\d{9}$/

/**
 * 校验字符串是否为有效的中国大陆手机号
 *
 * @param value 待校验的手机号字符串
 */
export function validMobile(value: string) {
  return MOBILE_REG.test(value)
}

/**
 * 创建手机号格式表单校验函数
 *
 * @param message 校验失败时的错误提示
 */
export function validateMobile(message: string): Validator {
  return async (_rule, value) => {
    if (isString(value) && value && !validMobile(value)) {
      return Promise.reject(new Error(message))
    }
    return Promise.resolve()
  }
}
