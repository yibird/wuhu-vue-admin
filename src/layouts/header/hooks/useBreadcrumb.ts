import { computed } from 'vue'
import { appStore, permissionStore } from '@/store'
import { useTabs } from '@/hooks'
import { findPath } from '@zhouchengfeng/okay'
import { menusToOptions } from '@/utils'
import type { IMenu } from '#/config'

export function useBreadcrumb() {
  const { currentTab, openTab } = useTabs()
  const app = appStore()
  const permission = permissionStore()
  const show = computed(() => app.header.showBreadcrumb)
  const showIcon = computed(() => app.header.showBreadCrumbIcon)

  const items = computed<IMenu[]>(() => {
    const tab = currentTab.value
    const menuId = tab?.menuId
    if (!menuId) return []

    // 优先利用 tab.level 做 O(depth) 映射查询，避免每次切页都做全树 DFS
    if (tab.level) {
      const idMap = permission.menuCache.idMap
      const path = tab.level
        .split('-')
        .map((id) => Reflect.get(idMap, id) as IMenu | undefined)
        .filter((item): item is IMenu => Boolean(item))
      if (path.length > 0 && path[path.length - 1]?.id === menuId) {
        return path
      }
    }

    return findPath(permission.menus, menuId)
  })

  const dropdownMenus = computed(() =>
    items.value.map((item) =>
      item.children?.length ? menusToOptions(item.children) : []
    )
  )

  return {
    show,
    showIcon,
    items,
    dropdownMenus,
    openMenu: openTab,
  }
}
