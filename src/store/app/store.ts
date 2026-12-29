import { defineStore, storeToRefs } from 'pinia'
import {
  LOCALE,
  THEME_MODE,
  HEADER_WIDGET,
  MENU_MODE,
  SIDER_THEME,
  TAB_THEME,
  FONT_FAMILY,
  LOADING_ADNIMATION,
  PAGE_ANIMATION,
  PAGE_ANIMATION_MODE,
} from '@/constants'
import logo from '@/assets/svg/logo.svg'
import { isPlainObject } from '@/utils/is'
import { appEnv } from '@/utils'
import { getFontFamilyOption } from '@/config'
import { deduplicatedStorage } from '../storage'
import {
  APP_CONFIG_ENUMS,
  APP_CONFIG_NUMBER_RANGES,
  isNumberInRange,
  isValidRgbTriplet,
  sanitizeHeaderWidgets,
} from './config-validation'
import type { AppStoreState } from './types'

/**
 * 清洗从 localStorage 恢复的 AppStoreState，防止 null / 错误类型导致首屏启动崩溃
 */
export function sanitizeAppStoreState(
  raw: Partial<AppStoreState>
): AppStoreState {
  const defaults = createInitialState()
  const mergeSection = <K extends keyof AppStoreState>(
    key: K
  ): AppStoreState[K] => {
    const incoming = raw[key]
    if (!isPlainObject(incoming)) return defaults[key]
    return { ...defaults[key], ...incoming } as AppStoreState[K]
  }

  const next: AppStoreState = {
    sider: mergeSection('sider'),
    header: mergeSection('header'),
    tabs: mergeSection('tabs'),
    footer: mergeSection('footer'),
    animation: mergeSection('animation'),
    lockscreen: mergeSection('lockscreen'),
    app: mergeSection('app'),
    copyright: mergeSection('copyright'),
    shortcutKey: mergeSection('shortcutKey'),
  }

  next.app.logo = logo
  if (!isValidRgbTriplet(next.app.themeColor)) {
    next.app.themeColor = defaults.app.themeColor
  }
  if (!APP_CONFIG_ENUMS['app.themeMode']!.has(next.app.themeMode)) {
    next.app.themeMode = defaults.app.themeMode
  }
  if (!APP_CONFIG_ENUMS['app.menuMode']!.has(next.app.menuMode)) {
    next.app.menuMode = defaults.app.menuMode
  }
  if (!APP_CONFIG_ENUMS['app.locale']!.has(next.app.locale)) {
    next.app.locale = defaults.app.locale
  }
  if (!APP_CONFIG_ENUMS['sider.theme']!.has(next.sider.theme)) {
    next.sider.theme = defaults.sider.theme
  }
  if (!APP_CONFIG_ENUMS['tabs.theme']!.has(next.tabs.theme)) {
    next.tabs.theme = defaults.tabs.theme
  }
  if (
    !isNumberInRange(next.sider.width, APP_CONFIG_NUMBER_RANGES['sider.width']!)
  ) {
    next.sider.width = defaults.sider.width
  }
  if (
    !isNumberInRange(
      next.sider.collapsedWidth,
      APP_CONFIG_NUMBER_RANGES['sider.collapsedWidth']!
    )
  ) {
    next.sider.collapsedWidth = defaults.sider.collapsedWidth
  }
  if (
    !isNumberInRange(
      next.app.borderRadius,
      APP_CONFIG_NUMBER_RANGES['app.borderRadius']!
    )
  ) {
    next.app.borderRadius = defaults.app.borderRadius
  }
  if (
    !isNumberInRange(
      next.app.pageCacheMax,
      APP_CONFIG_NUMBER_RANGES['app.pageCacheMax']!
    )
  ) {
    next.app.pageCacheMax = defaults.app.pageCacheMax
  }
  if (typeof next.sider.showCollapse !== 'boolean') {
    next.sider.showCollapse = defaults.sider.showCollapse
  }
  next.header.widgets = Array.isArray(next.header.widgets)
    ? sanitizeHeaderWidgets(next.header.widgets)
    : defaults.header.widgets
  next.app.font = {
    ...getFontFamilyOption(next.app.font?.family ?? FONT_FAMILY.Outfit),
  }
  return next
}

const createInitialState = (): AppStoreState => {
  return {
    sider: {
      show: true,
      theme: SIDER_THEME.Dark,
      fixed: false,
      width: 240,
      collapsed: false,
      collapsedWidth: 60,
      showCollapse: true,
      showLogo: true,
      showSearch: true,
      showAdvancedNav: true,
    },
    header: {
      show: true,
      fixed: true,
      showBreadcrumb: true,
      showBreadCrumbIcon: true,
      widgets: [
        HEADER_WIDGET.Search,
        HEADER_WIDGET.TaskCenter,
        HEADER_WIDGET.DownloadCenter,
        HEADER_WIDGET.NoteBook,
        HEADER_WIDGET.Theme,
        HEADER_WIDGET.Translate,
        HEADER_WIDGET.Notice,
        HEADER_WIDGET.LockScreen,
        HEADER_WIDGET.FullScreen,
        HEADER_WIDGET.Setting,
        HEADER_WIDGET.AI,
      ],
    },
    tabs: {
      show: true,
      showIcon: true,
      theme: TAB_THEME.Block,
    },
    footer: { show: false, fixed: false },
    animation: {
      enableProgressBar: true,
      enablePageLoading: true,
      loadingAnimation: LOADING_ADNIMATION.Beat,
      pageAnimation: PAGE_ANIMATION.SlideLeft,
      pageAnimationMode: PAGE_ANIMATION_MODE.OUT_INT,
    },
    lockscreen: {},
    app: {
      name: appEnv.appName,
      logo,
      themeMode: THEME_MODE.Light,
      themeColor: '22 119 255',
      locale: LOCALE.ZH_CN,
      // 复制一份:持久化恢复时的 $patch 是深合并,直接引用 fontOptions 里的对象会被改写,
      // 导致字体面板出现重复项(常量数组被持久化数据污染)
      font: { ...getFontFamilyOption(FONT_FAMILY.Outfit) },
      menuMode: MENU_MODE.Vertical,
      pageCache: true,
      pageCacheMax: 10,
      showWatermark: true,
      checkUpdate: true,
      borderRadius: 2,
      colourWeakness: false,
      greyMode: false,
    },
    copyright: {
      show: false,
      companyName: '呜呼科技',
      companyUrl: 'https://www.wohu.tech',
      icpNo: '粤ICP备2023000000号',
      icpUrl: 'https://beian.miit.gov.cn/',
      date: '2025',
    },
    shortcutKey: {
      enabled: true,
      search: true,
      logout: true,
      lockScreen: true,
    },
  }
}

export const appStore = defineStore('wuhu-vue-admin:app', {
  state: createInitialState,
  actions: {
    setCollapsed(collapsed: boolean) {
      this.sider.collapsed = collapsed
    },
    toggleCollapsed() {
      this.setCollapsed(!this.sider.collapsed)
    },
  },
  persist: {
    omit: ['app.logo'],
    storage: deduplicatedStorage,
    afterHydrate: ({ store }) => {
      Object.assign(store.$state, sanitizeAppStoreState(store.$state))
    },
  },
})

export const useAppStore = () => {
  const store = appStore()
  return { ...store, ...storeToRefs(store) }
}
