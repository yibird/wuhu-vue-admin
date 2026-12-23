import { VitePWA } from 'vite-plugin-pwa'

export function pwaPlugin() {
  return VitePWA({
    registerType: 'autoUpdate',
    manifest: {
      name: 'Wuhu Vue Admin',
      short_name: 'Wuhu Admin',
      theme_color: '#ffffff',
      background_color: '#ffffff',
      display: 'standalone',
      icons: [
        {
          src: '/logo.svg',
          sizes: 'any',
          type: 'image/svg+xml',
          purpose: 'any',
        },
      ],
    },
    workbox: {
      // 仅预缓存应用壳文件，避免安装期下载 30MB+ 全部懒加载路由 chunk 挤占首屏带宽
      globPatterns: [
        'index.html',
        'manifest.webmanifest',
        'logo.svg',
        'preferences.js',
      ],
      globIgnores: ['**/*.map'],
      runtimeCaching: [
        {
          urlPattern: /\/assets\/.*\.(?:js|css|woff2?)$/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'wuhu-hashed-assets',
            expiration: {
              maxEntries: 200,
              maxAgeSeconds: 30 * 24 * 60 * 60,
            },
            cacheableResponse: {
              statuses: [0, 200],
            },
          },
        },
      ],
    },
  })
}
