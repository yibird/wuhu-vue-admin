import { progressBarPlugin } from './progress-bar'
import { titlePlugin } from './title'

import type { Router } from 'vue-router'
import type { RouterPlugin } from './types'

export const plugins: RouterPlugin[] = [progressBarPlugin, titlePlugin]

export function setupRouterPlugins(
  router: Router,
  plugins: RouterPlugin[] = []
) {
  const beforeEachPlugins = plugins.filter((p) => p.hooks.onBeforeEach)
  const beforeResolvePlugins = plugins.filter((p) => p.hooks.onBeforeResolve)
  const afterEachPlugins = plugins.filter((p) => p.hooks.onAfterEach)

  const removeBeforeEach = beforeEachPlugins.length
    ? router.beforeEach((to, from) => {
        for (const plugin of beforeEachPlugins) {
          const result = plugin.hooks.onBeforeEach!(to, from)
          if (result === false) return false
          if (
            result &&
            typeof (result as Promise<unknown>).then === 'function'
          ) {
            return (result as Promise<boolean | void>).then((resolved) =>
              resolved === false ? false : undefined
            )
          }
        }
      })
    : undefined

  const removeBeforeResolve = beforeResolvePlugins.length
    ? router.beforeResolve(async (to, from) => {
        for (const plugin of beforeResolvePlugins) {
          const result = await plugin.hooks.onBeforeResolve!(to, from)
          if (result === false) return false
        }
      })
    : undefined

  const removeAfterEach = afterEachPlugins.length
    ? router.afterEach((to, from) => {
        for (const plugin of afterEachPlugins) {
          plugin.hooks.onAfterEach!(to, from)
        }
      })
    : undefined

  return {
    dispose() {
      removeBeforeEach?.()
      removeBeforeResolve?.()
      removeAfterEach?.()
      for (const plugin of plugins) {
        plugin.onDispose?.()
      }
    },
  }
}

export type {
  RouterPlugin,
  RouterPluginHooks,
  RouterPluginOptions,
} from './types'
