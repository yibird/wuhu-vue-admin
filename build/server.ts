import type { ServerOptions } from 'vite'

const ENV = {
  PORT: 5234,
  API_PROXY_URL: 'http://localhost:8080',
}

export function createServer(env: Record<string, string> = {}) {
  const proxyTarget = env.VITE_API_PROXY_URL ?? ENV.API_PROXY_URL
  const port = Number(env.VITE_APP_PORT ?? ENV.PORT)
  // 显式绑定 IPv4 回环:Node 解析 localhost 可能只监听 ::1,
  // 浏览器访问 127.0.0.1 时会连接被拒绝。
  const host = env.VITE_APP_HOST ?? '127.0.0.1'

  return {
    cors: true,
    host,
    port,
    proxy: {
      '^/api': {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  } as ServerOptions
}
