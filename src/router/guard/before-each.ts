import { authStore, permissionStore } from '@/store'
import { menus } from '@/config'
import { usePermission } from '@/hooks/usePermission'
import { getToken } from '@/utils'
import { getSafeRedirect } from '../utils'
import { markRouteViewPending } from '../utils/route'

import type { Router } from 'vue-router'
import type { IRouteMeta } from '../types'

export function setupGlobalBeforeEachRouteGuard(router: Router) {
  const { hasPermission } = usePermission()

  return router.beforeEach((to) => {
    const auth = authStore()
    const permissions = permissionStore()
    const token = getToken()
    const isPublic = to.matched.some((record) => record.meta.public === true)

    if (isPublic) {
      if (to.path === '/login' && token) {
        if (auth.userInfo) {
          return getSafeRedirect(to.query.redirect)
        }
        auth.logout()
      }
      return true
    }

    // userInfo 随 Pinia 持久化,刷新后可直接复用;
    // 本地信息缺失(旧版本或存储被清理)时无法恢复登录态。
    if (!token || !auth.userInfo) {
      auth.logout()
      return {
        path: '/login',
        query: to.fullPath === '/' ? undefined : { redirect: to.fullPath },
        replace: true,
      }
    }

    if (permissions.menus.length === 0) {
      permissions.setMenus(menus)
    }

    const permission = to.meta.permission as IRouteMeta['permission']

    if (to.path === '/403') return true

    if (permission && !hasPermission(permission)) {
      return { path: '/403', replace: true }
    }

    // 鉴权放行后立刻加载目标视图 chunk（与离场动画并行），未就绪时内容区显示 Loading
    markRouteViewPending(to.path)

    return true
  })
}
