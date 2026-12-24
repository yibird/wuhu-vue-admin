import type { ServerOptions } from 'vite'

const ENV = {
  PORT: 5234,
  API_PROXY_URL: 'http://localhost:8080',
}

export function createServer(env: Record<string, string> = {}) {
  const proxyTarget = env.VITE_API_PROXY_URL ?? ENV.API_PROXY_URL
  const port = Number(env.VITE_APP_PORT ?? ENV.PORT)
  const host = env.VITE_APP_HOST ?? '127.0.0.1'
  return {
    cors: true,
    host,
    port,
    watch: {
      // 避免 Windows 下 Chokidar 对技能目录、静态字体切片与非源码目录逐文件建立 fs.watch 句柄，
      // 防止刚启动时同步阻塞事件循环 2~3 秒
      ignored: [
        '**/.agents/**',
        '**/.claude/**',
        '**/.husky/**',
        '**/.github/**',
        '**/.vscode/**',
        '**/.workbuddy-ai/**',
        '**/dist/**',
        '**/coverage/**',
        '**/tests/**',
        '**/images/**',
        '**/src/assets/fonts/**',
      ],
    },
    proxy: {
      '^/api': {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  } as ServerOptions
}
