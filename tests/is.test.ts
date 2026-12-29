import assert from 'node:assert/strict'
import test from 'node:test'
import {
  isBool,
  isEmpty,
  isFunc,
  isNullish,
  isNumber,
  isObject,
  isPlainObject,
  isRecord,
  isString,
  isValidationError,
} from '@/utils/is'

test('isEmpty 将 nullish 视为空', () => {
  assert.equal(isEmpty(null), true)
  assert.equal(isEmpty(undefined), true)
})

test('isEmpty 判断字符串与数组长度', () => {
  assert.equal(isEmpty(''), true)
  assert.equal(isEmpty(' '), false)
  assert.equal(isEmpty([]), true)
  assert.equal(isEmpty([0]), false)
})

test('isEmpty 判断 Map 与 Set', () => {
  assert.equal(isEmpty(new Map()), true)
  assert.equal(isEmpty(new Map([['a', 1]])), false)
  assert.equal(isEmpty(new Set()), true)
  assert.equal(isEmpty(new Set([1])), false)
})

test('isEmpty 只把无键普通对象视为空', () => {
  assert.equal(isEmpty({}), true)
  assert.equal(isEmpty(Object.create(null)), true)
  assert.equal(isEmpty({ a: undefined }), false)
  assert.equal(isEmpty(new Date()), false)
  assert.equal(isEmpty(/a/), false)
  assert.equal(isEmpty(new (class Test {})()), false)
})

test('isEmpty 不把数字与布尔值视为空', () => {
  assert.equal(isEmpty(0), false)
  assert.equal(isEmpty(false), false)
  assert.equal(
    isEmpty(() => {}),
    false
  )
})

test('isRecord 仅把非 null 且非数组的对象视作记录对象', () => {
  assert.equal(isRecord({}), true)
  assert.equal(isRecord(Object.create(null)), true)
  assert.equal(isRecord({ a: 1 }), true)
  assert.equal(isRecord(new Date()), true)
  assert.equal(isRecord(new (class Test {})()), true)

  assert.equal(isRecord(null), false)
  assert.equal(isRecord(undefined), false)
  assert.equal(isRecord([]), false)
  assert.equal(isRecord('text'), false)
  assert.equal(isRecord(0), false)
  assert.equal(isRecord(false), false)
  assert.equal(
    isRecord(() => {}),
    false
  )
})

test('isPlainObject 仅把原型为 Object.prototype 或 null 的对象视作普通对象', () => {
  assert.equal(isPlainObject({}), true)
  assert.equal(isPlainObject({ a: 1 }), true)
  assert.equal(isPlainObject(Object.create(null)), true)

  assert.equal(isPlainObject(null), false)
  assert.equal(isPlainObject(undefined), false)
  assert.equal(isPlainObject([]), false)
  assert.equal(isPlainObject(new Date()), false)
  assert.equal(isPlainObject(/a/), false)
  assert.equal(isPlainObject(new Map()), false)
  assert.equal(isPlainObject(new Set()), false)
  assert.equal(isPlainObject(new (class Test {})()), false)
  assert.equal(isPlainObject('text'), false)
  assert.equal(isPlainObject(1), false)
  assert.equal(isPlainObject(true), false)
  assert.equal(
    isPlainObject(() => {}),
    false
  )
})

test('基础类型守卫函数正确判断各类值', () => {
  assert.equal(isNullish(null), true)
  assert.equal(isNullish(undefined), true)
  assert.equal(isNullish(''), false)
  assert.equal(isNullish(0), false)
  assert.equal(isNullish(false), false)

  assert.equal(isString(''), true)
  assert.equal(isString('abc'), true)
  assert.equal(isString(123), false)

  assert.equal(isNumber(0), true)
  assert.equal(isNumber(Number.NaN), true)
  assert.equal(isNumber('0'), false)

  assert.equal(isBool(true), true)
  assert.equal(isBool(false), true)
  assert.equal(isBool(0), false)

  assert.equal(
    isFunc(() => {}),
    true
  )
  assert.equal(isFunc({}), false)

  assert.equal(isObject({}), true)
  assert.equal(isObject([]), true)
  assert.equal(isObject(new Date()), true)
  assert.equal(isObject(null), false)
  assert.equal(
    isObject(() => {}),
    false
  )

  assert.equal(isValidationError({ errorFields: [] }), true)
  assert.equal(isValidationError({ message: 'err' }), false)
  assert.equal(isValidationError([]), false)
  assert.equal(isValidationError(null), false)
})
