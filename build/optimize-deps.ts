import type { DepOptimizationOptions } from 'vite'

/**
 * 依赖预构建配置
 */
export function createOptimizeDeps(): DepOptimizationOptions {
  return {
    entries: ['index.html'],
    holdUntilCrawlEnd: false,
    include: [
      // 核心框架
      'vue',
      'vue-router',
      'pinia',
      'pinia-plugin-persistedstate',
      'vue-i18n',
      // UI 与国际化
      'antdv-next',
      'antdv-next/locale/zh_CN',
      'antdv-next/locale/en_GB',
      // 布局与通用基础设施
      '@vueuse/core',
      '@zhouchengfeng/okay',
      'dayjs',
      'es-toolkit/array/partition',
      'es-toolkit/function/debounce',
      'es-toolkit/function/throttle',
      'es-toolkit/object/omit',
      'es-toolkit/predicate/isEqual',
      'ky',
      'topbar',
      'pinyin-pro',
      'neosanitize',
      '@wuhu-vue-ui/scrollbar',
      '@wuhu-vue-ui/number-ticker',
      '@wuhu-vue-ui/view',
      '@wuhu-vue-ui/error-boundary',
      '@wuhu-vue-ui/gradient-text',
      '@wuhu-vue-ui/text-animate',
      '@wuhu-vue-ui/sliding-highlight',
      '@wuhu-vue-ui/motion-group',
      '@dnd-kit/vue',
      '@dnd-kit/vue/sortable',
      '@dnd-kit/dom',
      '@dnd-kit/helpers',
      // 默认首屏仪表盘（/dashboard/analysis）图表依赖
      'echarts/core',
      'echarts/charts',
      'echarts/components',
      'echarts/renderers',
      'vue-echarts',
    ],
    rolldownOptions: {
      plugins: [
        {
          name: 'w-skip-lazy-views-on-dep-scan',
          resolveId: {
            // 依赖扫描期跳过非首屏懒加载路由视图，Rolldown 原生 Rust filter 会自动归一化路径分隔符
            filter: {
              id: {
                include: /(?:^|\/)views\/.+\/index\.(?:vue|tsx)$/,
                exclude: /(?:^|\/)views\/dashboard\/analysis\//,
              },
            },
            handler(source) {
              return { id: source, external: true }
            },
          },
        },
      ],
    },
  }
}
