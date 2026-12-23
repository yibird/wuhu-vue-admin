import { createRouter, createWebHistory } from 'vue-router'
import { registerTabRoutePrefetcher } from '@/hooks/useTabs'
import { routes } from './routes'
import { useRegisterRoutes } from './hooks/useRegisterRoutes'
import { plugins, setupRouterPlugins } from './plugins'
import { setupGlobalRouteGuard } from './guard'
import { prefetchRouteView } from './utils'
import type { App } from 'vue'

export const router = createRouter({
  history: createWebHistory(),
  routes,
})

export function setupRouter(app: App) {
  registerTabRoutePrefetcher(prefetchRouteView)
  const { isRegistered, registerRoutes } = useRegisterRoutes(router)
  if (!isRegistered.value) {
    registerRoutes()
  }
  setupGlobalRouteGuard(router)
  const routerPlugins = setupRouterPlugins(router, plugins)
  app.use(router)
  return () => {
    routerPlugins.dispose()
  }
}
