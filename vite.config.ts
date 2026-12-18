import { resolve } from 'node:path'
import { defineConfig, loadEnv, type ConfigEnv } from 'vite'
import { lazyPlugins } from 'vite-plus'
import { createBuild } from './build/build.ts'
import { createCss } from './build/css.ts'
import { fmt } from './build/fmt.ts'
import { lint } from './build/lint.ts'
import { createOptimizeDeps } from './build/optimize-deps.ts'
import { createResolve } from './build/resolve.ts'
import { run } from './build/run.ts'
import { createServer } from './build/server.ts'

export default defineConfig(({ command, mode }: ConfigEnv) => {
  const envDir = resolve(process.cwd(), 'env')
  const env = loadEnv(mode, envDir, '')

  return {
    envDir,
    resolve: createResolve(),
    server: createServer(env),
    plugins: lazyPlugins(async () => {
      const { createPlugin } = await import('./build/plugins/index.ts')
      return createPlugin({ command, mode, env })
    }),
    optimizeDeps: createOptimizeDeps(),
    build: createBuild(command),
    devtools: { enabled: false },
    experimental: {
      // bundledDev: true,
    },
    css: createCss(),
    lint,
    fmt,
    run,
  }
})
