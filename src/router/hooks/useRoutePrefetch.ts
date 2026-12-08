import { permissionStore } from '@/store'
import { isMenu } from '../utils/menu'
import { normalizePath } from '../utils/path'
import { prefetchRouteView } from '../utils/route'

/** 已预取的路径,避免重复触发动态导入 */
const prefetchedPaths = new Set<string>()

/**
 * 路由预取
 *
 * 复用 permissionStore 的 menuCache，避免重复扁平化整棵菜单树；
 * 预取只在首次触发时加载对应 chunk,失败时移除记录以便下次重试。
 */
export function useRoutePrefetch() {
  /**
   * 根据菜单 id 获取已注册的路由 path
   *
   * @param menuId 菜单 id
   */
  function getRoutePath(menuId: string) {
    const menu = Reflect.get(permissionStore().menuCache.idMap, menuId)
    if (!menu || !isMenu(menu)) return undefined
    return normalizePath(menu.path)
  }

  /**
   * 按路由 path 预取页面组件
   *
   * @param path 路由 path
   */
  function prefetchByPath(path: string) {
    const normalized = normalizePath(path)
    if (prefetchedPaths.has(normalized)) return

    prefetchedPaths.add(normalized)
    prefetchRouteView(normalized)?.catch(() => {
      prefetchedPaths.delete(normalized)
    })
  }

  /**
   * 按菜单 id 预取页面组件
   *
   * @param menuId 菜单 id
   */
  function prefetchByMenuId(menuId: string) {
    const path = getRoutePath(menuId)
    if (path) prefetchByPath(path)
  }

  return {
    getRoutePath,
    prefetchByMenuId,
    prefetchByPath,
  }
}
