import { onScopeDispose } from 'vue'
import { createSharedComposable } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { permissionStore, tabsStore } from '@/store'
import { toRouteTabKey } from '@/store/tabs/util'
import { isUrl } from '@/utils'
import type { TabNavOption } from '@/store/tabs/types'

/**
 * 可选的路由视图预取回调（由 router 初始化时注入），
 * 避免 hooks -> router 的静态循环引用并保持纯逻辑单测在 Node 环境可运行。
 */
let tabRoutePrefetcher: ((path: string) => unknown) | undefined

export function registerTabRoutePrefetcher(
  prefetcher: (path: string) => unknown
) {
  tabRoutePrefetcher = prefetcher
}

/**
 * 解析 Tab 对应的路由 path
 *
 * 外链菜单不是路由,点击后由地址栏承载 URL(形如 `/https://example.com`),
 * useIframe 再去掉首个 `/` 还原为 iframe 地址。
 * 必须以 `/` 开头,vue-router 才会按绝对路径解析,否则会被拼到当前路由后面。
 *
 * @param path Tab 的 path,内链为路由 path,外链为完整 URL
 * @returns 可直接交给 router.push 的绝对 path
 */
export function toRoutePath(path: string) {
  return isUrl(path) ? `/${path}` : path
}

/**
 * 连续两帧后执行
 *
 * 先让 Tab 激活态与顶部指示线完成首帧提交,再切路由,
 * 否则路由组件的激活/挂载会在同一个任务里阻塞线条过渡。
 *
 * @param callback 两帧后执行的回调
 * @returns 取消函数,连续切换时用于丢弃上一次调度
 */
export function runAfterTwoFrames(callback: () => void) {
  let secondFrameId: number | undefined
  const firstFrameId = requestAnimationFrame(() => {
    secondFrameId = requestAnimationFrame(() => {
      secondFrameId = undefined
      callback()
    })
  })

  return () => {
    cancelAnimationFrame(firstFrameId)
    if (secondFrameId !== undefined) cancelAnimationFrame(secondFrameId)
    secondFrameId = undefined
  }
}

/**
 * Tab 与路由的同步副作用,全局只注册一次
 *
 * useTabs() 目前有 20+ 处调用(布局、面包屑、搜索面板以及各详情页),
 * 若把这两个 watcher 留在 useTabs 里,一次 Tab 切换会同时跑 N 个 watcher、
 * 并发发起 N 次 router.push,数量还会随缓存页面增加。
 */
const useTabsNavigation = createSharedComposable(() => {
  const router = useRouter()
  const route = useRoute()
  const store = tabsStore()

  function getHistoryTabKey(): string | undefined {
    if (typeof history === 'undefined') return undefined
    const tabKey = (history.state as { tabKey?: unknown } | null)?.tabKey
    return typeof tabKey === 'string' ? tabKey : undefined
  }

  function navigateTab(option: TabNavOption) {
    const path = toRoutePath(option.path)
    const resolved = router.resolve({ path, query: option.query })
    // 当前路由已处于目标 Tab(完整路径含 query 一致且携带相同 tabKey)时不再重复导航
    if (
      route.fullPath === resolved.fullPath &&
      getHistoryTabKey() === option.key
    ) {
      return
    }
    return router
      .push({
        ...option,
        path,
        state: {
          tabKey: option.key,
        },
      })
      .catch(() => {})
  }

  /** 延迟导航的取消函数,连续切换 Tab 时只保留最后一次 */
  let cancelNavigation: (() => void) | undefined

  watch(
    () => store.activeKey,
    (activeKey) => {
      const tab = activeKey
        ? store.tabs.find((item) => item.key === activeKey)
        : store.homeTab
      if (!tab) return

      cancelNavigation?.()
      // 切 Tab 瞬间即开始预加载目标页面 chunk，不等待两帧延迟与旧页面离场动画
      if (tab.path && !isUrl(tab.path)) {
        tabRoutePrefetcher?.(tab.path)
      }
      if (typeof requestAnimationFrame === 'undefined') {
        navigateTab(tab)
        return
      }
      cancelNavigation = runAfterTwoFrames(() => navigateTab(tab))
    }
  )

  /**
   * 路由变化时同步选中项
   *
   * 优先用 navigateTab 写入的 history state 恢复自定义 Tab;
   * 直接通过 url 访问(含带 query 的隐藏子页面)时,匹配已有 Tab 或补建路由 Tab,
   * 确保侧边栏、顶部菜单和面包屑都能准确高亮对应的父菜单项。
   */
  function syncActiveTabFromRoute() {
    cancelNavigation?.()
    cancelNavigation = undefined
    const stateKey = getHistoryTabKey()
    if (stateKey && stateKey === store.homeTab?.key) {
      if (store.activeKey !== undefined) store.changeTab()
      return
    }

    const routeTabKey = toRouteTabKey(route.path, route.query)
    const metaMenuId = route.meta.id ? String(route.meta.id) : undefined
    const candidateKeys = [stateKey, routeTabKey, metaMenuId].filter(
      (key): key is string => Boolean(key)
    )

    for (const key of candidateKeys) {
      if (store.homeTab && key === store.homeTab.key) {
        if (store.activeKey !== undefined) store.changeTab()
        return
      }
      const existing = store.tabs.find((item) => item.key === key)
      if (existing) {
        if (store.activeKey !== existing.key) store.changeTab(existing.key)
        return
      }
    }

    const permission = permissionStore()
    const menu =
      (metaMenuId
        ? Reflect.get(permission.menuCache.idMap, metaMenuId)
        : undefined) ?? Reflect.get(permission.menuCache.pathMap, route.path)
    if (!menu?.path) return

    if (store.homeTab && menu.id === store.homeTab.key) {
      if (store.activeKey !== undefined) store.changeTab()
      return
    }

    const hasQuery = Object.keys(route.query).length > 0
    if (menu.type === 3 || hasQuery) {
      store.openRouteTab({
        path: route.path,
        query: route.query,
        title: menu.title,
        icon: menu.icon,
      })
      return
    }

    store.openTab(menu.id)
  }

  watch(() => route.fullPath, syncActiveTabFromRoute, { immediate: true })

  onScopeDispose(() => cancelNavigation?.())
})

export function useTabs() {
  const router = useRouter()
  const store = tabsStore()
  const permission = permissionStore()

  useTabsNavigation()

  /**
   * 按路由 path 打开对应菜单 Tab
   *
   * 页面内直接 router.push 不会建立 Tab(Tab 只在 openTab 时创建),
   * 凡是「打开站内某个菜单页面」的入口都应走这里:
   * 命中菜单则新增或激活对应 Tab,非菜单路由退化为普通跳转。
   *
   * @param path 目标路由 path
   * @returns 是否命中菜单并打开了 Tab
   */
  async function openTabByPath(path: string) {
    const menu = permission.menuCache.pathMap[path]
    if (!menu) {
      await router.push(path)
      return false
    }
    return store.openTab(menu.id)
  }

  return {
    ...store,
    ...storeToRefs(store),
    openTabByPath,
  }
}
