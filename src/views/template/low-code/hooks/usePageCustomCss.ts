import { onBeforeUnmount, watchEffect } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { toValue } from 'vue'

/**
 * 将低代码页面级自定义 CSS 安全挂载到文档 head（卸载时自动清理）
 */
export function usePageCustomCss(
  cssSource: MaybeRefOrGetter<string | undefined>,
  scopeAttr: string
) {
  let styleEl: HTMLStyleElement | null = null

  const stop = watchEffect(() => {
    const raw = (toValue(cssSource) ?? '').trim()
    if (!raw) {
      if (styleEl) {
        styleEl.remove()
        styleEl = null
      }
      return
    }
    if (!styleEl) {
      styleEl = document.createElement('style')
      styleEl.setAttribute('data-lc-page-css', scopeAttr)
      document.head.appendChild(styleEl)
    }
    // 剥离潜在 @import / javascript: 协议
    styleEl.textContent = raw
      .replace(/@import\b[^;]*;?/gi, '')
      .replace(/javascript:/gi, '')
  })

  onBeforeUnmount(() => {
    stop()
    styleEl?.remove()
    styleEl = null
  })
}
