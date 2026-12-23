import { existsSync, statSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { dirname, extname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SRC_DIR = resolve(ROOT_DIR, 'src')
const TYPES_DIR = resolve(ROOT_DIR, 'types')

function tryResolveFile(basePath) {
  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.mts`,
    `${basePath}.js`,
    `${basePath}.mjs`,
    resolve(basePath, 'index.ts'),
    resolve(basePath, 'index.js'),
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href
    }
  }
  return null
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'antdv-next' || specifier.startsWith('antdv-next/')) {
      return { url: 'test-stub://antdv-next', shortCircuit: true }
    }

    if (specifier.startsWith('@/')) {
      const target = tryResolveFile(resolve(SRC_DIR, specifier.slice(2)))
      if (target) return { url: target, shortCircuit: true }
    }

    if (specifier.startsWith('#/')) {
      const target = tryResolveFile(resolve(TYPES_DIR, specifier.slice(2)))
      if (target) return { url: target, shortCircuit: true }
    }

    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      context.parentURL?.startsWith('file:')
    ) {
      const parentDir = dirname(fileURLToPath(context.parentURL))
      const rawTarget = resolve(parentDir, specifier)
      if (!extname(rawTarget) || !existsSync(rawTarget)) {
        const target = tryResolveFile(rawTarget)
        if (target) return { url: target, shortCircuit: true }
      }
    }

    return nextResolve(specifier, context)
  },
  load(url, context, nextLoad) {
    if (url === 'test-stub://antdv-next') {
      return {
        format: 'module',
        source: `
          export const message = { error() {}, success() {}, warning() {}, info() {} }
          export const ConfigProvider = { config() {} }
          export const theme = { darkAlgorithm: {}, defaultAlgorithm: {} }
          export default {}
        `,
        shortCircuit: true,
      }
    }
    if (
      url.endsWith('.svg') ||
      url.endsWith('.css') ||
      url.endsWith('.less') ||
      url.endsWith('.vue')
    ) {
      return {
        format: 'module',
        source: 'export default {}',
        shortCircuit: true,
      }
    }
    if (url.endsWith('/src/utils/env.ts')) {
      return {
        format: 'module',
        source: `
          export const appEnv = {
            appPort: 5555,
            appName: 'Wuhu-admin',
            appTitle: 'Wuhu-admin',
            apiBaseUrl: '/api',
            apiTimeout: 10000,
            apiRetryLimit: 3,
            apiMaxRetryAfter: 30000,
          }
          export const isDev = false
          export const isProd = false
          export const isTest = true
        `,
        shortCircuit: true,
      }
    }
    if (url.endsWith('/src/router/utils/route.ts')) {
      const loaded = nextLoad(url, context)
      const pattern = /import\.meta\.glob\s*(?:<[^>]*>)?\s*\([\s\S]*?\)/g
      if (typeof loaded.source === 'string') {
        return {
          ...loaded,
          source: loaded.source.replace(pattern, '({})'),
        }
      }
      if (loaded.source instanceof Uint8Array) {
        const text = new TextDecoder().decode(loaded.source)
        return {
          ...loaded,
          source: text.replace(pattern, '({})'),
        }
      }
      return loaded
    }
    return nextLoad(url, context)
  },
})
