import topbar, { type TopbarConfigOptions } from 'topbar'
import { watch, type WatchStopHandle } from 'vue'
import { appStore } from '@/store'
import { isRouteViewLoaded, prefetchRouteView } from '../utils'
import type { RouterPlugin } from './types'

function getBarColors(themeColor: string) {
  return {
    '0.2': `rgb(${themeColor} / 75%)`,
    '0.6': `rgb(${themeColor} / 85%)`,
    '1.0': `rgb(${themeColor} / 100%)`,
  }
}

const defaultOptions: TopbarConfigOptions = {
  autoRun: true,
  barThickness: 2,
  shadowBlur: 0,
}

const setConfig = (options: TopbarConfigOptions, themeColor: string) => {
  topbar.config({
    ...options,
    barColors: getBarColors(themeColor),
  })
}

export function createProgressBarPlugin(
  options: TopbarConfigOptions = {}
): RouterPlugin {
  let watcher: WatchStopHandle | undefined
  let hideTimer: ReturnType<typeof setTimeout> | undefined
  let navSeq = 0
  const mergedOptions = {
    ...defaultOptions,
    ...options,
  }
  const watchThemeColor = () => {
    if (watcher) return
    const store = appStore()
    watcher = watch(
      () => store.app.themeColor,
      (val) => setConfig(mergedOptions, val),
      { immediate: true }
    )
  }

  const clearHideTimer = () => {
    if (!hideTimer) return
    clearTimeout(hideTimer)
    hideTimer = undefined
  }

  const scheduleHide = (delay: number, seq: number) => {
    clearHideTimer()
    hideTimer = setTimeout(() => {
      hideTimer = undefined
      if (seq === navSeq) topbar.hide()
    }, delay)
  }

  return {
    name: 'progress-bar',
    hooks: {
      onBeforeEach() {
        navSeq += 1
        clearHideTimer()
        if (!appStore().animation.enableProgressBar) return
        watchThemeColor()
        topbar.show()
      },
      onAfterEach(to) {
        if (!appStore().animation.enableProgressBar) {
          topbar.hide()
          return
        }
        const currentSeq = navSeq
        // 路由视图 chunk 已就绪时，待离场/入场转场衔接后平滑收起
        if (isRouteViewLoaded(to.path)) {
          scheduleHide(220, currentSeq)
          return
        }
        // 路由 chunk 仍在异步加载中：等真实加载完成再收起进度条，避免提前消失
        const pending = prefetchRouteView(to.path)
        if (!pending) {
          scheduleHide(220, currentSeq)
          return
        }
        pending
          .catch(() => {})
          .finally(() => {
            if (currentSeq !== navSeq) return
            scheduleHide(120, currentSeq)
          })
      },
    },
    onDispose() {
      watcher?.()
      watcher = undefined
      clearHideTimer()
      topbar.hide()
    },
  }
}

export const progressBarPlugin = createProgressBarPlugin()
