/**
 * 类型守卫与运行时类型判断工具函数
 *
 * 所有判断函数均接收 unknown 参数，并提供对应的 TypeScript 类型收窄能力
 */

const objectToString = Object.prototype.toString
const objectGetPrototypeOf = Object.getPrototypeOf

type AnyFunction = (...args: any[]) => any

type TypedArray =
  | Int8Array
  | Uint8Array
  | Uint8ClampedArray
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | Float32Array
  | Float64Array
  | BigInt64Array
  | BigUint64Array

function getTag(value: unknown): string {
  return objectToString.call(value)
}

function hasTag(value: unknown, tag: string): boolean {
  return getTag(value) === `[object ${tag}]`
}

// -----------------------------------------------------------------------------
// Nullish
// -----------------------------------------------------------------------------

/**
 * 判断值是否为 null
 *
 * @param value 待判断的值
 */
export function isNull(value: unknown): value is null {
  return value === null
}

/**
 * 判断值是否为 undefined
 *
 * @param value 待判断的值
 */
export function isUndefined(value: unknown): value is undefined {
  return value === undefined
}

/**
 * 判断值是否为 null 或 undefined
 *
 * @param value 待判断的值
 */
export function isNullish(value: unknown): value is null | undefined {
  return value == null
}

/**
 * 判断值是否为空
 *
 * - null / undefined 视为空
 * - 空字符串、空数组视为空
 * - 空 Map / Set 视为空
 * - 无自有可枚举属性的普通对象视为空
 * - 数字、布尔值、函数、日期等其他值不视为空
 *
 * @param value 待判断的值
 */
export function isEmpty(value: unknown): boolean {
  if (value == null) return true

  if (typeof value === 'string' || Array.isArray(value)) {
    return value.length === 0
  }

  if (value instanceof Map || value instanceof Set) {
    return value.size === 0
  }

  if (typeof value === 'object') {
    const prototype = Object.getPrototypeOf(value)
    if (prototype === Object.prototype || prototype === null) {
      return Object.keys(value).length === 0
    }
  }

  return false
}

// -----------------------------------------------------------------------------
// Primitive
// -----------------------------------------------------------------------------

/**
 * 判断值是否为字符串
 *
 * @param value 待判断的值
 */
export function isString(value: unknown): value is string {
  return typeof value === 'string'
}

/**
 * 判断值是否为数字（包含 NaN 与 Infinity）
 *
 * @param value 待判断的值
 */
export function isNumber(value: unknown): value is number {
  return typeof value === 'number'
}

/**
 * 判断值是否为有限数字（排除 NaN、Infinity 与 -Infinity）
 *
 * @param value 待判断的值
 */
export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * 判断值是否为整数
 *
 * @param value 待判断的值
 */
export function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value)
}

/**
 * 判断值是否为安全整数
 *
 * @param value 待判断的值
 */
export function isSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value)
}

/**
 * 判断值是否为数字类型的 NaN
 *
 * @param value 待判断的值
 */
export function isNaN(value: unknown): value is number {
  return typeof value === 'number' && Number.isNaN(value)
}

/**
 * 判断值是否为布尔值
 *
 * @param value 待判断的值
 */
export function isBool(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

/**
 * 判断值是否为 BigInt
 *
 * @param value 待判断的值
 */
export function isBigInt(value: unknown): value is bigint {
  return typeof value === 'bigint'
}

/**
 * 判断值是否为 Symbol
 *
 * @param value 待判断的值
 */
export function isSymbol(value: unknown): value is symbol {
  return typeof value === 'symbol'
}

/**
 * 判断值是否为原始值（string / number / boolean / bigint / symbol / null / undefined）
 *
 * @param value 待判断的值
 */
export function isPrimitive(
  value: unknown
): value is string | number | boolean | bigint | symbol | null | undefined {
  return (
    value === null || (typeof value !== 'object' && typeof value !== 'function')
  )
}

// -----------------------------------------------------------------------------
// Object
// -----------------------------------------------------------------------------

/**
 * 判断值是否为非 null 的对象（包含数组与内置对象实例）
 *
 * @param value 待判断的值
 */
export function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null
}

/**
 * 判断值是否为类对象（非 null 的对象或函数）
 *
 * @param value 待判断的值
 */
export function isObjectLike(value: unknown): value is object | AnyFunction {
  return (
    (typeof value === 'object' && value !== null) || typeof value === 'function'
  )
}

/**
 * 判断值是否为非 null 且非数组的记录对象
 *
 * @param value 待判断的值
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return isObject(value) && !Array.isArray(value)
}

/**
 * 判断值是否为普通对象（原型为 null 或顶级 Object.prototype，兼容跨 realm）
 *
 * @param value 待判断的值
 */
export function isPlainObject(
  value: unknown
): value is Record<string, unknown> {
  if (getTag(value) !== '[object Object]') return false
  const prototype = objectGetPrototypeOf(value)

  if (prototype === null) {
    return true
  }

  return objectGetPrototypeOf(prototype) === null
}

/**
 * 判断值是否为不包含任何自有键（含 Symbol 键）的空普通对象
 *
 * @param value 待判断的值
 */
export function isEmptyObject(
  value: unknown
): value is Record<string, unknown> {
  return isPlainObject(value) && Reflect.ownKeys(value).length === 0
}

// -----------------------------------------------------------------------------
// Array
// -----------------------------------------------------------------------------

/**
 * 判断值是否为数组
 *
 * @param value 待判断的值
 */
export function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value)
}

/**
 * 判断值是否为类数组对象（非 null/undefined、非函数，且 length 为非负安全整数）
 *
 * @param value 待判断的值
 */
export function isArrayLike(value: unknown): value is { length: number } {
  if (value == null || typeof value === 'function') return false
  const length = (value as { length?: unknown }).length

  return (
    typeof length === 'number' && Number.isSafeInteger(length) && length >= 0
  )
}

/**
 * 判断值是否为 arguments 对象
 *
 * @param value 待判断的值
 */
export function isArguments(value: unknown): value is IArguments {
  return hasTag(value, 'Arguments')
}

// -----------------------------------------------------------------------------
// Function
// -----------------------------------------------------------------------------

/**
 * 判断值是否为函数
 *
 * @param value 待判断的值
 */
export function isFunc(value: unknown): value is AnyFunction {
  return typeof value === 'function'
}

/**
 * 判断值是否为异步函数（AsyncFunction）
 *
 * @param value 待判断的值
 */
export function isAsyncFunc(value: unknown): value is AnyFunction {
  return hasTag(value, 'AsyncFunction')
}

/**
 * 判断值是否为生成器函数（GeneratorFunction）
 *
 * @param value 待判断的值
 */
export function isGeneratorFunc(value: unknown): value is AnyFunction {
  return hasTag(value, 'GeneratorFunction')
}

/**
 * 判断值是否为异步生成器函数（AsyncGeneratorFunction）
 *
 * @param value 待判断的值
 */
export function isAsyncGeneratorFunc(value: unknown): value is AnyFunction {
  return hasTag(value, 'AsyncGeneratorFunction')
}

// -----------------------------------------------------------------------------
// Promise
// -----------------------------------------------------------------------------

/**
 * 判断值是否为原生 Promise 实例
 *
 * @param value 待判断的值
 */
export function isPromise<T = unknown>(value: unknown): value is Promise<T> {
  return hasTag(value, 'Promise')
}

/**
 * 判断值是否为 PromiseLike（类对象且包含函数类型的 then 方法）
 *
 * @param value 待判断的值
 */
export function isPromiseLike<T = unknown>(
  value: unknown
): value is PromiseLike<T> {
  return (
    isObjectLike(value) &&
    typeof (value as { then?: unknown }).then === 'function'
  )
}

// -----------------------------------------------------------------------------
// Date & RegExp
// -----------------------------------------------------------------------------

/**
 * 判断值是否为 Date 对象
 *
 * @param value 待判断的值
 */
export function isDate(value: unknown): value is Date {
  return hasTag(value, 'Date')
}

/**
 * 判断值是否为有效的 Date 对象（排除 Invalid Date）
 *
 * @param value 待判断的值
 */
export function isValidDate(value: unknown): value is Date {
  return isDate(value) && !Number.isNaN(Date.prototype.getTime.call(value))
}

/**
 * 判断值是否为 RegExp 正则对象
 *
 * @param value 待判断的值
 */
export function isRegExp(value: unknown): value is RegExp {
  return hasTag(value, 'RegExp')
}

// -----------------------------------------------------------------------------
// Error
// -----------------------------------------------------------------------------

/**
 * 判断值是否为 Error 实例
 *
 * @param value 待判断的值
 */
export function isError(value: unknown): value is Error {
  return value instanceof Error || hasTag(value, 'Error')
}

/**
 * 判断值是否为 AggregateError 实例
 *
 * @param value 待判断的值
 */
export function isAggregateError(value: unknown): value is AggregateError {
  return hasTag(value, 'AggregateError')
}

/**
 * 判断是否为表单校验错误对象（包含 errorFields 字段）
 *
 * @param error 捕获到的异常
 */
export function isValidationError(
  error: unknown
): error is { errorFields: unknown[] } {
  return isRecord(error) && 'errorFields' in error
}

// -----------------------------------------------------------------------------
// Map & Set
// -----------------------------------------------------------------------------

/**
 * 判断值是否为 Map 实例
 *
 * @param value 待判断的值
 */
export function isMap<K = unknown, V = unknown>(
  value: unknown
): value is Map<K, V> {
  return hasTag(value, 'Map')
}

/**
 * 判断值是否为 WeakMap 实例
 *
 * @param value 待判断的值
 */
export function isWeakMap<K extends WeakKey = WeakKey, V = unknown>(
  value: unknown
): value is WeakMap<K, V> {
  return hasTag(value, 'WeakMap')
}

/**
 * 判断值是否为 Set 实例
 *
 * @param value 待判断的值
 */
export function isSet<T = unknown>(value: unknown): value is Set<T> {
  return hasTag(value, 'Set')
}

/**
 * 判断值是否为 WeakSet 实例
 *
 * @param value 待判断的值
 */
export function isWeakSet<T extends WeakKey = WeakKey>(
  value: unknown
): value is WeakSet<T> {
  return hasTag(value, 'WeakSet')
}

// -----------------------------------------------------------------------------
// ArrayBuffer & TypedArray
// -----------------------------------------------------------------------------

/**
 * 判断值是否为 ArrayBuffer 实例
 *
 * @param value 待判断的值
 */
export function isArrayBuffer(value: unknown): value is ArrayBuffer {
  return hasTag(value, 'ArrayBuffer')
}

/**
 * 判断值是否为 SharedArrayBuffer 实例
 *
 * @param value 待判断的值
 */
export function isSharedArrayBuffer(
  value: unknown
): value is SharedArrayBuffer {
  return hasTag(value, 'SharedArrayBuffer')
}

/**
 * 判断值是否为 DataView 实例
 *
 * @param value 待判断的值
 */
export function isDataView(value: unknown): value is DataView {
  return hasTag(value, 'DataView')
}

/**
 * 判断值是否为 TypedArray 视图（不含 DataView）
 *
 * @param value 待判断的值
 */
export function isTypedArray(value: unknown): value is TypedArray {
  return ArrayBuffer.isView(value) && !isDataView(value)
}

/**
 * 判断值是否为 ArrayBufferView（TypedArray 或 DataView）
 *
 * @param value 待判断的值
 */
export function isArrayBufferView(value: unknown): value is ArrayBufferView {
  return ArrayBuffer.isView(value)
}

// -----------------------------------------------------------------------------
// Boxed primitives
// -----------------------------------------------------------------------------

/**
 * 判断值是否为 String 装箱对象（如 new String()）
 *
 * @param value 待判断的值
 */
// oxlint-disable-next-line typescript/no-wrapper-object-types
export function isStringObject(value: unknown): value is String {
  return hasTag(value, 'String')
}

/**
 * 判断值是否为 Number 装箱对象（如 new Number()）
 *
 * @param value 待判断的值
 */
// oxlint-disable-next-line typescript/no-wrapper-object-types
export function isNumberObject(value: unknown): value is Number {
  return hasTag(value, 'Number')
}

/**
 * 判断值是否为 Boolean 装箱对象（如 new Boolean()）
 *
 * @param value 待判断的值
 */
// oxlint-disable-next-line typescript/no-wrapper-object-types
export function isBoolObject(value: unknown): value is Boolean {
  return hasTag(value, 'Boolean')
}

/**
 * 判断值是否为 BigInt 装箱对象（如 Object(1n)）
 *
 * @param value 待判断的值
 */
// oxlint-disable-next-line typescript/no-wrapper-object-types
export function isBigIntObject(value: unknown): value is Object {
  return hasTag(value, 'BigInt')
}

/**
 * 判断值是否为 Symbol 装箱对象（如 Object(Symbol())）
 *
 * @param value 待判断的值
 */
// oxlint-disable-next-line typescript/no-wrapper-object-types
export function isSymbolObject(value: unknown): value is Object {
  return hasTag(value, 'Symbol')
}

// -----------------------------------------------------------------------------
// Other built-in objects
// -----------------------------------------------------------------------------

/**
 * 判断值是否为 URL 实例
 *
 * @param value 待判断的值
 */
export function isURL(value: unknown): value is URL {
  return hasTag(value, 'URL')
}

/**
 * 判断值是否为 URLSearchParams 实例
 *
 * @param value 待判断的值
 */
export function isURLSearchParams(value: unknown): value is URLSearchParams {
  return hasTag(value, 'URLSearchParams')
}

/**
 * 判断值是否为 Blob 实例
 *
 * @param value 待判断的值
 */
export function isBlob(value: unknown): value is Blob {
  return hasTag(value, 'Blob')
}

/**
 * 判断值是否为 File 实例
 *
 * @param value 待判断的值
 */
export function isFile(value: unknown): value is File {
  return hasTag(value, 'File')
}

/**
 * 判断值是否为 FormData 实例
 *
 * @param value 待判断的值
 */
export function isFormData(value: unknown): value is FormData {
  return hasTag(value, 'FormData')
}

/**
 * 判断值是否为 Headers 实例
 *
 * @param value 待判断的值
 */
export function isHeaders(value: unknown): value is Headers {
  return hasTag(value, 'Headers')
}

/**
 * 判断值是否为 Request 实例
 *
 * @param value 待判断的值
 */
export function isRequest(value: unknown): value is Request {
  return hasTag(value, 'Request')
}

/**
 * 判断值是否为 Response 实例
 *
 * @param value 待判断的值
 */
export function isResponse(value: unknown): value is Response {
  return hasTag(value, 'Response')
}

/**
 * 判断值是否为 Promise 构造函数本身
 *
 * @param value 待判断的值
 */
export function isPromiseConstructor(
  value: unknown
): value is PromiseConstructor {
  return value === Promise
}
