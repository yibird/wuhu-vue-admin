import { defineComponent, h, markRaw, shallowRef } from 'vue'
import { normalizePath } from './path'

import type { Component, PropType } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import type { IMenu } from '#/config'

type RouteModule = { default: Component }
type RouteLoader<T = unknown> = () => Promise<T>

const routeModules = import.meta.glob<RouteModule>(
  [
    '/src/views/**/index.vue',
    '/src/views/**/index.tsx',
    '!/src/views/**/components/**',
  ],
  { eager: false }
)

const VIEW_BASE = '/src/views'
const VIEW_FILE_SUFFIXES = [
  '/index/index.vue',
  '/index/index.tsx',
  '/index.vue',
  '/index.tsx',
] as const

/**
 * 从视图文件路径提取路由路径
 *
 * @param filePath - 视图文件路径（如 /src/views/user/list/index.vue）
 * @returns 路由路径（如 /user/list），如果不匹配返回 undefined
 */
function toRoutePath(filePath: string) {
  const normalized = filePath.replaceAll('\\', '/')
  for (const suffix of VIEW_FILE_SUFFIXES) {
    if (!normalized.endsWith(suffix)) continue
    const routePath = normalized.slice(VIEW_BASE.length, -suffix.length)
    return normalizePath(routePath)
  }
  return undefined
}

/**
 * 根据路由模块创建模块缓存,用于优化路由查找速度
 *
 * @returns 路由模块缓存
 */
function createRouteModuleCache() {
  const cache = new Map<string, RouteLoader<RouteModule>>()
  for (const [filePath, loader] of Object.entries(routeModules)) {
    const routePath = toRoutePath(filePath)
    if (!routePath) continue
    if (cache.has(routePath)) {
      console.warn(`[router] Duplicate route component: ${routePath}`)
      continue
    }
    cache.set(routePath, loader)
  }
  return cache
}

const moduleCache = createRouteModuleCache()

/** 已加载完成的路由模块缓存：命中后可直接同步渲染，避免重复异步微任务与 Loading 闪烁 */
const resolvedModuleCache = new Map<string, Component>()

/** 加载中的路由模块 Promise 缓存：预取与路由挂载共享同一请求，避免重复拉取 */
const inFlightLoads = new Map<string, Promise<RouteModule>>()

/**
 * 统一加载并缓存路由视图模块
 */
function loadRouteModule(
  routePath: string,
  loader: RouteLoader<RouteModule>
): Promise<RouteModule> {
  const resolved = resolvedModuleCache.get(routePath)
  if (resolved) {
    return Promise.resolve({ default: resolved })
  }

  const pending = inFlightLoads.get(routePath)
  if (pending) return pending

  const request = loader()
    .then((mod) => {
      resolvedModuleCache.set(routePath, markRaw(mod.default))
      return mod
    })
    .finally(() => {
      if (inFlightLoads.get(routePath) === request) {
        inFlightLoads.delete(routePath)
      }
    })

  inFlightLoads.set(routePath, request)
  return request
}

/**
 * 根据路由 path 获取组件名,组件名用于 KeepAlive 缓存控制
 * @param path 路由 path
 * @returns 组件名
 */
export function getComponentName(path: string) {
  return path
    .split(/[/-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}

/**
 * 判断目标路由视图模块是否已加载到内存缓存
 *
 * @param path 路由路径
 */
export function isRouteViewLoaded(path: string): boolean {
  const normalized = normalizePath(path)
  return !moduleCache.has(normalized) || resolvedModuleCache.has(normalized)
}

/**
 * 预加载视图路由组件
 *
 * 提前触发并复用同一个模块加载 Promise，让页面 chunk 与菜单点击/Tab 切页/离场动画并行加载；
 * 页面实际挂载时直接命中 resolvedModuleCache 同步渲染，不再重复请求。
 *
 * @param path 路由路径
 * @returns 预加载 Promise,没有匹配的视图时返回 undefined
 */
export function prefetchRouteView(path: string) {
  const normalized = normalizePath(path)
  const loader = moduleCache.get(normalized)
  if (!loader) return undefined
  return loadRouteModule(normalized, loader)
}

/**
 * 正在加载视图模块的目标路由 path
 *
 * 导航开始且目标页面 chunk 未就绪时写入，加载结束（成功或失败）后清空；
 * 内容区据此展示 Loading 遮罩，覆盖旧页面离场动画与 chunk 下载的整个空窗期。
 */
export const pendingRouteViewPath = shallowRef<string | null>(null)

/**
 * 标记目标路由进入加载态，并在视图模块加载结束后自动清除
 *
 * @param path 目标路由 path
 */
export function markRouteViewPending(path: string) {
  const normalized = normalizePath(path)
  const loader = moduleCache.get(normalized)
  if (!loader || resolvedModuleCache.has(normalized)) {
    pendingRouteViewPath.value = null
    return
  }
  pendingRouteViewPath.value = normalized
  loadRouteModule(normalized, loader)
    .catch(() => {})
    .finally(() => {
      if (pendingRouteViewPath.value === normalized) {
        pendingRouteViewPath.value = null
      }
    })
}

/**
 * 清除路由加载态（导航被取消或重定向时调用）
 */
export function clearRouteViewPending() {
  pendingRouteViewPath.value = null
}

/**
 * 路由组件加载失败兜底视图，支持一键重新加载
 */
const RouteLoadError = defineComponent({
  name: 'RouteLoadError',
  props: {
    onRetry: {
      type: Function as PropType<() => void>,
      required: true,
    },
  },
  setup(props) {
    return () =>
      h(
        'div',
        {
          class:
            'absolute inset-0 z-10 flex flex-col items-center justify-center gap-12 bg-page px-16 text-center',
        },
        [
          h(
            'div',
            { class: 'text-sm font-500 text-main' },
            '页面模块加载失败，请检查网络或刷新重试'
          ),
          h(
            'button',
            {
              type: 'button',
              class:
                'cursor-pointer rounded-6 border-0 bg-primary px-14 py-7 text-xs font-500 text-white transition-opacity hover:opacity-90',
              onClick: () => props.onRetry(),
            },
            '重新加载'
          ),
        ]
      )
  },
})

/**
 * 创建带名称的路由组件
 *
 * - 已预加载或已访问过的路由直接同步渲染，零 Loading 闪烁；
 * - 尚未加载完成的路由立即渲染铺满内容区的 RouteLoading（无 200ms 空白延迟），
 *   与顶部进度条保持同步，加载失败支持一键重试；
 * - 保留稳定组件名供 KeepAlive include 匹配，且不使用 Suspense 以保留页面切场动画。
 *
 * @param loader - 组件加载器
 * @param name - 组件名称
 * @param routePath - 归一化后的路由路径
 * @returns 带名称的 Vue 组件
 */
const createRouteComponent = (
  loader: RouteLoader<RouteModule>,
  name: string,
  routePath: string
) => {
  return defineComponent({
    name,
    setup(_, { attrs, slots }) {
      const loadState = shallowRef<'loading' | 'loaded' | 'error'>(
        resolvedModuleCache.has(routePath) ? 'loaded' : 'loading'
      )

      const startLoad = () => {
        if (resolvedModuleCache.has(routePath)) {
          loadState.value = 'loaded'
          return
        }
        loadState.value = 'loading'
        void loadRouteModule(routePath, loader)
          .then(() => {
            loadState.value = 'loaded'
          })
          .catch((error) => {
            console.error(`[router] Failed to load view "${routePath}":`, error)
            loadState.value = 'error'
          })
      }

      if (loadState.value !== 'loaded') {
        startLoad()
      }

      return () => {
        if (loadState.value === 'loaded') {
          const resolved = resolvedModuleCache.get(routePath)
          if (resolved) return h(resolved, attrs, slots)
        }
        if (loadState.value === 'error') {
          return h(RouteLoadError, { onRetry: startLoad })
        }
        // 加载中的视觉由内容区统一的 Loading 遮罩承接，这里只占位
        return h('div', { class: 'absolute inset-0' })
      }
    },
  })
}

/**
 * 获取路由元信息
 *
 * @param menu 菜单项
 * @returns 路由元信息
 */
function getRouteMeta(menu: IMenu) {
  return {
    id: menu.id,
    title: menu.title,
    keepAlive: menu.keepAlive ?? true,
    permission: menu.permission,
    hideInMenu: menu.type === 3,
    isExternal: menu.isExternal ?? false,
  }
}

/**
 * 将菜单项转换为路由配置
 *
 * @param menu - 菜单项
 * @returns 路由配置对象，如果菜单无效返回 null
 */
export const menuToRoute = (
  menu: RequiredKeys<IMenu, 'path'>
): RouteRecordRaw | null => {
  // 1.获取组件path
  const routePath = normalizePath(menu.path)
  // 2.根据组件path 获取对应组件
  const loader = moduleCache.get(routePath)
  if (!loader) {
    console.error(
      `[router] No view component found for menu "${menu.title}" (${routePath}).`
    )
    return null
  }
  // 3.获取组件名,组件名用于Keepalive缓存控制
  const componentName = getComponentName(routePath)
  // 4.根据loader和组件名创建route 组件
  const component = createRouteComponent(loader, componentName, routePath)

  return {
    path: routePath,
    name: componentName,
    component,
    meta: getRouteMeta(menu),
  }
}
