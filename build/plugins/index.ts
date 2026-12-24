import { unocssPlugin } from './unocss.ts'
import { fontsPlugin } from './fonts.ts'
import { componentsPlugin } from './components.ts'
import { vuePlugin } from './vue.ts'
import { autoImportPlugin } from './auto-import.ts'
import { loadingPlugin } from './loading.ts'
import type { PluginOption } from 'vite'

interface CreatePluginOptions {
  command: 'build' | 'serve'
  mode: string
  env: Record<string, string>
}

async function getDevPlugins({ command }: CreatePluginOptions) {
  const isDev = command === 'serve'
  if (!isDev) return []
  const { mockPlugin } = await import('./mock.ts')
  return [mockPlugin()]
}

async function getProdPlugins({
  command,
  mode,
  env,
}: CreatePluginOptions): Promise<PluginOption[]> {
  if (command !== 'build') return []
  const [
    { pwaPlugin },
    { updateNoticePlugin },
    { compressionPlugin },
    { imageOptimizerPlugin },
  ] = await Promise.all([
    import('./pwa.ts'),
    import('./update-notice.ts'),
    import('./compression.ts'),
    import('./image-optimizer.ts'),
  ])
  const plugins: PluginOption[] = [
    pwaPlugin(),
    updateNoticePlugin(),
    compressionPlugin(),
    imageOptimizerPlugin(),
  ]

  if (mode === 'analyze' || env.VITE_ANALYZE === 'true') {
    const { visualizerPlugin } = await import('./visualizer.ts')
    plugins.unshift(visualizerPlugin({ raw: true }))
  }

  return plugins
}

export async function createPlugin(options: CreatePluginOptions) {
  const isDev = options.command === 'serve'
  const plugins: PluginOption[] = [
    vuePlugin(),
    componentsPlugin({ isDev }),
    autoImportPlugin({ isDev }),
    fontsPlugin(),
    unocssPlugin(),
    loadingPlugin(),
  ]
  const devPlugins = await getDevPlugins(options)
  const prodPlugins = await getProdPlugins(options)
  return [...plugins, ...devPlugins, ...prodPlugins]
}
