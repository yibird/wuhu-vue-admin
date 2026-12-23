import { markRaw, shallowRef } from 'vue'
import type { Component } from 'vue'
import { bundleLoader } from './bundle-loader'
import type { LoadBundleOptions } from './bundle-loader'
import type { MaterialLoadState, RegisteredComponent } from './types'
import type {
  BundleSchema,
  ComponentDefinition,
  MaterialSchema,
} from '../schema/types'

/**
 * 注册表响应式版本号（组件面板、物料中心、节点解析器依赖它感知注册/更新/下架）
 */
export const registryVersion = shallowRef(0)

function bumpRegistryVersion() {
  registryVersion.value += 1
}

/**
 * ComponentRegistry：统一管理内置组件与远程在线物料。
 *
 * 特点：
 * - 细粒度状态机（idle -> loading -> ready | error）通过 ShallowRef 驱动 UI 实时更新
 * - 重复注册幂等保护：同版本不重复加载；新版本/新 Bundle 自动清理旧缓存并升级
 * - Single-flight 解析：多节点并发使用同一远程物料时只触发一次加载
 */
export class ComponentRegistry {
  private readonly items = new Map<string, RegisteredComponent>()
  private readonly resolving = new Map<string, Promise<Component>>()

  register(
    definition: ComponentDefinition,
    options: { component?: Component; bundle?: BundleSchema } = {}
  ): RegisteredComponent {
    const rawComp = options.component ?? definition.renderer
    const component = rawComp ? markRaw(rawComp) : undefined
    const existing = this.items.get(definition.type)

    if (existing) {
      const sameVersion = existing.definition.version === definition.version
      const sameBundle =
        JSON.stringify(existing.bundle ?? null) ===
        JSON.stringify(options.bundle ?? null)
      if (sameVersion && sameBundle) {
        if (!existing.component && component) {
          existing.component = component
          existing.state.value = {
            status: 'ready',
            attempts: existing.state.value.attempts,
            loadedAt: Date.now(),
          }
          bumpRegistryVersion()
        }
        return existing
      }
      // 升级或变更 Bundle 地址：失效旧缓存
      bundleLoader.invalidate(definition.type, existing.bundle)
      this.resolving.delete(definition.type)
    }

    const state = shallowRef<MaterialLoadState>({
      status: component ? 'ready' : 'idle',
      attempts: 0,
      loadedAt: component ? Date.now() : undefined,
    })

    const item: RegisteredComponent = {
      definition: { ...definition, renderer: undefined },
      component,
      bundle: options.bundle,
      state,
    }
    this.items.set(definition.type, item)
    bumpRegistryVersion()
    return item
  }

  registerMaterial(
    material: MaterialSchema,
    component?: Component
  ): RegisteredComponent {
    return this.register(
      {
        ...material.definition,
        type: material.type,
        title: material.definition.title || material.name,
        version: material.version,
        category:
          material.category || material.definition.category || '远程物料',
        icon: material.icon || material.definition.icon || 'i-lucide:package',
        kind: material.definition.acceptsChildren ? 'container' : 'remote',
      },
      {
        bundle: material.bundle,
        component,
      }
    )
  }

  unregister(type: string): boolean {
    const existing = this.items.get(type)
    if (!existing) return false
    bundleLoader.invalidate(type, existing.bundle)
    this.items.delete(type)
    this.resolving.delete(type)
    bumpRegistryVersion()
    return true
  }

  has(type: string): boolean {
    return this.items.has(type)
  }

  get(type: string): RegisteredComponent | undefined {
    return this.items.get(type)
  }

  getDefinition(type: string): ComponentDefinition | undefined {
    return this.items.get(type)?.definition
  }

  list(): RegisteredComponent[] {
    return [...this.items.values()]
  }

  listRemoteMaterials(): MaterialSchema[] {
    return this.list()
      .filter((item): item is RegisteredComponent & { bundle: BundleSchema } =>
        Boolean(item.bundle)
      )
      .map((item) => ({
        id: `material-${item.definition.type}`,
        type: item.definition.type,
        name: item.definition.title,
        version: item.bundle.version || item.definition.version || '1.0.0',
        description: item.definition.description,
        icon: item.definition.icon,
        category: item.definition.category,
        definition: { ...item.definition, renderer: undefined },
        bundle: { ...item.bundle },
      }))
  }

  /**
   * 解析组件实现（支持强制重载与并发去重）
   */
  resolveComponent(
    type: string,
    options: LoadBundleOptions = {}
  ): Promise<Component> {
    const item = this.items.get(type)
    if (!item) {
      return Promise.reject(new Error(`组件 "${type}" 未注册`))
    }

    if (options.forceReload && item.bundle) {
      item.component = undefined
      this.resolving.delete(type)
    }

    if (item.component) {
      return Promise.resolve(item.component)
    }

    const inFlight = this.resolving.get(type)
    if (inFlight) return inFlight

    if (!item.bundle) {
      const errorMsg = `组件 "${type}" 缺少实现且未配置 Bundle`
      item.state.value = {
        status: 'error',
        error: errorMsg,
        attempts: item.state.value.attempts + 1,
      }
      return Promise.reject(new Error(errorMsg))
    }

    const startedAt = performance.now()
    const nextAttempts = item.state.value.attempts + 1
    item.state.value = {
      status: 'loading',
      attempts: nextAttempts,
    }

    const promise = bundleLoader
      .load(item.bundle, type, options)
      .then((component) => {
        const raw = markRaw(component)
        item.component = raw
        item.state.value = {
          status: 'ready',
          attempts: nextAttempts,
          loadedAt: Date.now(),
          durationMs: Math.round(performance.now() - startedAt),
        }
        this.resolving.delete(type)
        bumpRegistryVersion()
        return raw
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : '未知加载错误'
        item.state.value = {
          status: 'error',
          error: message,
          attempts: nextAttempts,
          durationMs: Math.round(performance.now() - startedAt),
        }
        this.resolving.delete(type)
        throw error instanceof Error ? error : new Error(message)
      })

    this.resolving.set(type, promise)
    return promise
  }
}

export const componentRegistry = new ComponentRegistry()
