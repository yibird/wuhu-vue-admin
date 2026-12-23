import type { StorageLike } from 'pinia-plugin-persistedstate'

/**
 * 带写入去重的 localStorage 适配器。
 *
 * pinia-plugin-persistedstate 会在任意状态变更（包含未持久化的 activeKey/loading）
 * 时触发 $subscribe 并序列化写入；缓存最近一次写入值可避免无变化时的同步磁盘写入。
 */
export function createDeduplicatedStorage(
  backing: StorageLike | undefined = typeof localStorage !== 'undefined'
    ? localStorage
    : undefined
): StorageLike {
  const lastWritten = new Map<string, string>()

  return {
    getItem(key: string) {
      const value = backing?.getItem(key) ?? null
      if (value !== null) {
        lastWritten.set(key, value)
      }
      return value
    },
    setItem(key: string, value: string) {
      if (lastWritten.get(key) === value) return
      lastWritten.set(key, value)
      backing?.setItem(key, value)
    },
  }
}

export const deduplicatedStorage = createDeduplicatedStorage()
