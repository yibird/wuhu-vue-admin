import { markRaw } from 'vue'
import type { Component } from 'vue'
import type { BundleSchema } from '../schema/types'

type BridgeListener = (component: Component) => void

/**
 * 全局物料运行时桥协议：
 * global 格式脚本通过 window.__WUHU_LOW_CODE__.vue 获取 Vue API，
 * 并通过 window.__WUHU_LOW_CODE__.register(type, component) 注册组件。
 */
export interface MaterialRuntimeBridge {
  vue: Record<string, unknown>
  components: Map<string, Component>
  listeners: Map<string, Set<BridgeListener>>
  register: (type: string, component: Component) => void
}

const BRIDGE_KEY = '__WUHU_LOW_CODE__'
const DEFAULT_TIMEOUT = 15000

function getBridge(): MaterialRuntimeBridge | undefined {
  return (window as unknown as Record<string, unknown>)[BRIDGE_KEY] as
    | MaterialRuntimeBridge
    | undefined
}

/**
 * 安装全局物料运行时桥（幂等）
 */
export function installMaterialRuntimeBridge(): MaterialRuntimeBridge {
  const existing = getBridge()
  if (existing) return existing

  const bridge: MaterialRuntimeBridge = {
    vue: {},
    components: new Map(),
    listeners: new Map(),
    register(type, component) {
      const raw = markRaw(component)
      bridge.components.set(type, raw)
      const waiters = bridge.listeners.get(type)
      if (waiters) {
        bridge.listeners.delete(type)
        for (const notify of waiters) notify(raw)
      }
    },
  }
  ;(window as unknown as Record<string, unknown>)[BRIDGE_KEY] = bridge
  return bridge
}

/**
 * 向远程物料桥注入受控 Vue 运行时 API
 */
export function provideMaterialVueApi(api: Record<string, unknown>) {
  const bridge = installMaterialRuntimeBridge()
  Object.assign(bridge.vue, api)
}

function hashString(input: string): string {
  let hash = 5381
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 33) ^ input.charCodeAt(i)
  }
  return (hash >>> 0).toString(36)
}

function appendCacheBust(url: string): string {
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}_lc_t=${Date.now()}`
}

/**
 * 校验标准 SRI（支持标准 Base64 与 Hex 两种摘要格式）
 */
async function verifyIntegrity(content: string, integrity: string) {
  if (!('crypto' in window) || !window.crypto.subtle) return
  const dashIndex = integrity.indexOf('-')
  if (dashIndex <= 0) {
    throw new Error(`Integrity 格式无效（示例: sha384-...）: ${integrity}`)
  }
  const algoRaw = integrity.slice(0, dashIndex).toUpperCase()
  const expected = integrity.slice(dashIndex + 1).trim()
  const algorithm = algoRaw.startsWith('SHA-')
    ? algoRaw
    : algoRaw.replace(/^SHA/, 'SHA-')

  const digestBuffer = await window.crypto.subtle.digest(
    algorithm,
    new TextEncoder().encode(content)
  )
  const bytes = new Uint8Array(digestBuffer)

  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  const actualBase64 = btoa(binary)
  const actualHex = Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

  if (actualBase64 !== expected && actualHex !== expected.toLowerCase()) {
    throw new Error(`物料完整性校验失败（SRI 不匹配）: ${integrity}`)
  }
}

function isValidVueComponent(candidate: unknown): candidate is Component {
  if (!candidate) return false
  if (typeof candidate === 'function') return true
  if (typeof candidate === 'object') {
    const record = candidate as Record<string, unknown>
    return (
      typeof record.render === 'function' ||
      typeof record.setup === 'function' ||
      typeof record.template === 'string' ||
      typeof record.__vccOpts === 'object' ||
      typeof record.name === 'string'
    )
  }
  return false
}

function extractComponentFromModule(
  mod: Record<string, unknown>,
  type: string,
  sourceLabel: string
): Component {
  const candidates = [mod.default, mod[type], mod]
  for (const item of candidates) {
    if (isValidVueComponent(item)) {
      return markRaw(item)
    }
  }
  throw new Error(
    `物料模块「${sourceLabel}」未导出有效的 Vue 组件（需 default 或命名导出 ${type}）`
  )
}

interface StyleEntry {
  promise: Promise<void>
  element: HTMLLinkElement
  owners: Set<string>
}

export interface LoadBundleOptions {
  /**
   * 强制忽略缓存并重新下载脚本/模块
   */
  forceReload?: boolean
}

/**
 * 生产级远程物料加载器（BundleLoader）：
 * - Single-flight 请求合并：并发渲染同一物料时仅加载一次，绝不重复注入 script/link
 * - 支持 ESM URL、Global/UMD 脚本（桥注册 / window[globalName]）、在线代码物料（inline）
 * - 标准 SRI Base64 校验 + 超时保护 + 失败清理（不缓存失败态，随时可重试）
 * - CSS 样式按 owner 引用计数管理，加载失败自动摘除并支持下架清理
 */
export class BundleLoader {
  private readonly componentCache = new Map<string, Component>()
  private readonly inFlight = new Map<string, Promise<Component>>()
  private readonly scriptLoads = new Map<string, Promise<void>>()
  private readonly styleLoads = new Map<string, StyleEntry>()

  private buildCacheKey(bundle: BundleSchema, type: string): string {
    if (bundle.format === 'inline') {
      return `inline:${type}@${bundle.version}:${hashString(bundle.code ?? '')}`
    }
    return `${bundle.format}:${bundle.url}@${bundle.version}#${bundle.globalName ?? type}`
  }

  async load(
    bundle: BundleSchema,
    type: string,
    options: LoadBundleOptions = {}
  ): Promise<Component> {
    const cacheKey = this.buildCacheKey(bundle, type)

    if (options.forceReload) {
      this.componentCache.delete(cacheKey)
      this.inFlight.delete(cacheKey)
      if (bundle.url) this.scriptLoads.delete(bundle.url)
      const bridge = getBridge()
      bridge?.components.delete(type)
    }

    const cached = this.componentCache.get(cacheKey)
    if (cached) return cached

    const pending = this.inFlight.get(cacheKey)
    if (pending) return pending

    const task = this.executeLoad(bundle, type, options)
      .then((component) => {
        const raw = markRaw(component)
        this.componentCache.set(cacheKey, raw)
        this.inFlight.delete(cacheKey)
        return raw
      })
      .catch((error: unknown) => {
        this.inFlight.delete(cacheKey)
        throw error
      })

    this.inFlight.set(cacheKey, task)
    return task
  }

  /**
   * 清除指定物料的缓存并释放其独享样式
   */
  invalidate(type: string, bundle?: BundleSchema) {
    if (bundle) {
      const key = this.buildCacheKey(bundle, type)
      this.componentCache.delete(key)
      this.inFlight.delete(key)
      if (bundle.url) this.scriptLoads.delete(bundle.url)
    } else {
      for (const key of this.componentCache.keys()) {
        if (key.includes(`#${type}`) || key.startsWith(`inline:${type}@`)) {
          this.componentCache.delete(key)
        }
      }
    }
    getBridge()?.components.delete(type)
    this.releaseStyles(type)
  }

  private async executeLoad(
    bundle: BundleSchema,
    type: string,
    options: LoadBundleOptions
  ): Promise<Component> {
    const timeout = bundle.timeout ?? DEFAULT_TIMEOUT
    await this.injectStyles(bundle, type, timeout)

    if (bundle.format === 'inline') {
      return this.loadInline(bundle, type)
    }
    if (!bundle.url?.trim()) {
      throw new Error(`物料 ${type} 未配置有效的 Bundle URL`)
    }
    if (bundle.format === 'global') {
      return this.loadGlobal(bundle, type, timeout, options.forceReload)
    }
    return this.loadEsm(bundle, type, timeout, options.forceReload)
  }

  private async loadInline(
    bundle: BundleSchema,
    type: string
  ): Promise<Component> {
    const code = bundle.code?.trim()
    if (!code) {
      throw new Error(`在线代码物料 ${type} 源码为空`)
    }
    installMaterialRuntimeBridge()
    const blob = new Blob([code], { type: 'text/javascript' })
    const blobUrl = URL.createObjectURL(blob)
    try {
      const mod = (await import(/* @vite-ignore */ blobUrl)) as Record<
        string,
        unknown
      >
      return extractComponentFromModule(mod, type, `inline:${type}`)
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      throw new Error(`在线代码编译/执行失败: ${reason}`)
    } finally {
      URL.revokeObjectURL(blobUrl)
    }
  }

  private async loadEsm(
    bundle: BundleSchema,
    type: string,
    timeout: number,
    forceReload?: boolean
  ): Promise<Component> {
    const requestUrl = forceReload ? appendCacheBust(bundle.url) : bundle.url

    const loadTask = async (): Promise<Component> => {
      let mod: Record<string, unknown>
      if (bundle.integrity) {
        const response = await fetch(requestUrl, {
          signal: AbortSignal.timeout(timeout),
        })
        if (!response.ok) {
          throw new Error(
            `ESM 模块下载失败 (HTTP ${response.status}): ${bundle.url}`
          )
        }
        const content = await response.text()
        await verifyIntegrity(content, bundle.integrity)
        const blob = new Blob([content], { type: 'text/javascript' })
        const blobUrl = URL.createObjectURL(blob)
        try {
          mod = (await import(/* @vite-ignore */ blobUrl)) as Record<
            string,
            unknown
          >
        } finally {
          URL.revokeObjectURL(blobUrl)
        }
      } else {
        mod = (await import(/* @vite-ignore */ requestUrl)) as Record<
          string,
          unknown
        >
      }
      return extractComponentFromModule(mod, type, bundle.url)
    }

    return this.withTimeout(
      loadTask(),
      timeout,
      `ESM 物料加载超时 (${timeout}ms): ${bundle.url}`
    )
  }

  private async loadGlobal(
    bundle: BundleSchema,
    type: string,
    timeout: number,
    forceReload?: boolean
  ): Promise<Component> {
    const bridge = installMaterialRuntimeBridge()

    // 若同脚本已提前注册该组件，直接命中
    if (!forceReload) {
      const alreadyRegistered = bridge.components.get(type)
      if (alreadyRegistered) return alreadyRegistered
      if (bundle.globalName) {
        const fromWindow = this.readWindowGlobal(bundle.globalName, type)
        if (fromWindow) return fromWindow
      }
    }

    const scriptUrl = forceReload ? appendCacheBust(bundle.url) : bundle.url
    const scriptKey = bundle.url

    let bridgeListener: BridgeListener | undefined
    const waitBridge = new Promise<Component>((resolve) => {
      bridgeListener = (component) => resolve(component)
      const set = bridge.listeners.get(type) ?? new Set<BridgeListener>()
      set.add(bridgeListener)
      bridge.listeners.set(type, set)
    })

    const loadScript = (): Promise<void> => {
      const existingScript = this.scriptLoads.get(scriptKey)
      if (existingScript && !forceReload) return existingScript

      const scriptPromise = new Promise<void>((resolve, reject) => {
        const script = document.createElement('script')
        script.src = scriptUrl
        script.async = true
        if (bundle.integrity) {
          script.integrity = bundle.integrity
          script.crossOrigin = 'anonymous'
        }
        const cleanup = () => {
          script.onload = null
          script.onerror = null
          script.remove()
        }
        script.onload = () => {
          cleanup()
          resolve()
        }
        script.onerror = () => {
          cleanup()
          this.scriptLoads.delete(scriptKey)
          reject(new Error(`脚本加载失败（网络错误或 404）: ${bundle.url}`))
        }
        document.head.appendChild(script)
      })

      this.scriptLoads.set(scriptKey, scriptPromise)
      return scriptPromise
    }

    const cleanupBridgeWaiter = () => {
      if (!bridgeListener) return
      const set = bridge.listeners.get(type)
      set?.delete(bridgeListener)
      if (set && set.size === 0) bridge.listeners.delete(type)
    }

    try {
      const component = await this.withTimeout(
        Promise.race([
          waitBridge,
          loadScript().then(() => {
            const registered = bridge.components.get(type)
            if (registered) return registered
            if (bundle.globalName) {
              const fromWindow = this.readWindowGlobal(bundle.globalName, type)
              if (fromWindow) return fromWindow
            }
            // 脚本已执行完毕但尚未调用 register，等待短暂微任务或报错
            return new Promise<Component>((resolve, reject) => {
              window.setTimeout(() => {
                const late = bridge.components.get(type)
                if (late) {
                  resolve(late)
                  return
                }
                const fromWindow = bundle.globalName
                  ? this.readWindowGlobal(bundle.globalName, type)
                  : undefined
                if (fromWindow) {
                  resolve(fromWindow)
                  return
                }
                reject(
                  new Error(
                    `脚本已加载但未注册组件 "${type}"（请确认调用 window.__WUHU_LOW_CODE__.register('${type}', comp) 或配置正确的 globalName）`
                  )
                )
              }, 300)
            })
          }),
        ]),
        timeout,
        `Global 物料加载超时 (${timeout}ms): ${bundle.url}`
      )
      return markRaw(component)
    } finally {
      cleanupBridgeWaiter()
    }
  }

  private readWindowGlobal(
    globalName: string,
    type: string
  ): Component | undefined {
    const raw = (window as unknown as Record<string, unknown>)[globalName]
    if (!raw) return undefined
    if (isValidVueComponent(raw)) return markRaw(raw)
    if (typeof raw === 'object') {
      const record = raw as Record<string, unknown>
      const candidate = record.default ?? record[type]
      if (isValidVueComponent(candidate)) return markRaw(candidate)
    }
    return undefined
  }

  private async injectStyles(
    bundle: BundleSchema,
    ownerType: string,
    timeout: number
  ) {
    const urls = (bundle.styles ?? []).map((u) => u.trim()).filter(Boolean)
    if (!urls.length) return

    await Promise.all(
      urls.map(async (url) => {
        const existing = this.styleLoads.get(url)
        if (existing) {
          existing.owners.add(ownerType)
          await existing.promise
          return
        }

        const link = document.createElement('link')
        link.rel = 'stylesheet'
        link.href = url
        link.dataset.lcStyle = url

        const promise = new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, Math.min(timeout, 8000))
          link.onload = () => {
            window.clearTimeout(timer)
            resolve()
          }
          link.onerror = () => {
            window.clearTimeout(timer)
            // 加载失败时移除并释放记录，允许后续重试
            link.remove()
            this.styleLoads.delete(url)
            resolve()
          }
        })

        const entry: StyleEntry = {
          promise,
          element: link,
          owners: new Set([ownerType]),
        }
        this.styleLoads.set(url, entry)
        document.head.appendChild(link)
        await promise
      })
    )
  }

  private releaseStyles(ownerType: string) {
    for (const [url, entry] of this.styleLoads.entries()) {
      entry.owners.delete(ownerType)
      if (entry.owners.size === 0) {
        entry.element.remove()
        this.styleLoads.delete(url)
      }
    }
  }

  private withTimeout<T>(
    promise: Promise<T>,
    ms: number,
    message: string
  ): Promise<T> {
    let timer = 0
    return Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new Error(message)), ms)
      }),
    ]).finally(() => {
      if (timer) window.clearTimeout(timer)
    })
  }
}

export const bundleLoader = new BundleLoader()
