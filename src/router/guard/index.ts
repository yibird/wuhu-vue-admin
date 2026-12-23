import { setupGlobalBeforeEachRouteGuard } from './before-each'
import { setupSessionExpiredRouteGuard } from './session-expired'
import { clearRouteViewPending } from '../utils/route'
import type { Router } from 'vue-router'

export function setupGlobalRouteGuard(router: Router) {
  const disposeBeforeEach = setupGlobalBeforeEachRouteGuard(router)
  const unsubscribeSessionExpired = setupSessionExpiredRouteGuard(router)
  // 导航被取消 / 重定向 / 出错时，避免 Loading 遮罩残留
  const disposeAfterEach = router.afterEach((_to, _from, failure) => {
    if (failure) clearRouteViewPending()
  })
  const disposeError = router.onError(() => clearRouteViewPending())
  return () => {
    disposeBeforeEach()
    unsubscribeSessionExpired()
    disposeAfterEach()
    disposeError()
  }
}
