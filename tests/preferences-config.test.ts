import assert from 'node:assert/strict'
import test from 'node:test'
import { FONT_FAMILY } from '@/constants'
import { getFontFamilyOption } from '@/config'
import { parseAppConfig } from '@/layouts/preferences/hooks/config-schema'
import { sanitizeAppStoreState } from '@/store/app/store'
import { sanitizeHeaderWidgets } from '@/store/app/config-validation'
import type { AppStoreState } from '@/store/app/types'

function createBaseConfig(): AppStoreState {
  return {
    sider: {
      show: true,
      theme: 'dark',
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
      widgets: ['search', 'theme'],
    },
    tabs: { show: true, showIcon: true, theme: 'block' },
    footer: { show: false, fixed: false },
    animation: {
      enableProgressBar: true,
      enablePageLoading: true,
      loadingAnimation: 'beat',
      pageAnimation: 'slide-left',
      pageAnimationMode: 'out-in',
    },
    lockscreen: {},
    app: {
      name: 'Wuhu',
      logo: 'logo.svg',
      themeMode: 'light',
      themeColor: '22 119 255',
      locale: 'zh_CN',
      font: { ...getFontFamilyOption(FONT_FAMILY.Outfit) },
      menuMode: 'vertical',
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
      companyName: 'Test',
      companyUrl: 'https://example.com',
      icpNo: '',
      icpUrl: '',
      date: '2026',
    },
    shortcutKey: {
      enabled: true,
      search: true,
      logout: true,
      lockScreen: true,
    },
  }
}

test('parseAppConfig rejects invalid enum values and out-of-range numbers', () => {
  const base = createBaseConfig()

  assert.throws(() => parseAppConfig({ app: { themeMode: 'neon' } }, base))
  assert.throws(() => parseAppConfig({ app: { menuMode: 'floating' } }, base))
  assert.throws(() => parseAppConfig({ app: { locale: 'jp' } }, base))
  assert.throws(() => parseAppConfig({ tabs: { theme: 'glass' } }, base))
  assert.throws(() => parseAppConfig({ sider: { width: 999 } }, base))
  assert.throws(() => parseAppConfig({ sider: { collapsedWidth: 10 } }, base))
  assert.throws(() => parseAppConfig({ app: { borderRadius: -1 } }, base))
  assert.throws(() =>
    parseAppConfig({ app: { borderRadius: Number.NaN } }, base)
  )
  assert.throws(() =>
    parseAppConfig({ animation: { pageAnimation: 'bounce-wild' } }, base)
  )
  assert.throws(() =>
    parseAppConfig({ header: { widgets: ['search', 'unknown-widget'] } }, base)
  )
})

test('parseAppConfig deduplicates valid header widgets and accepts showCollapse', () => {
  const base = createBaseConfig()
  const parsed = parseAppConfig(
    {
      sider: { showCollapse: false },
      header: { widgets: ['search', 'search', 'theme', 'ai'] },
    },
    base
  )

  assert.equal(parsed.sider.showCollapse, false)
  assert.deepEqual(parsed.header.widgets, ['search', 'theme', 'ai'])
})

test('sanitizeAppStoreState repairs invalid enums, bounds, widgets, and missing showCollapse', () => {
  const dirty = {
    sider: {
      width: 9999,
      collapsedWidth: 12,
      theme: 'purple',
    },
    header: {
      widgets: ['search', 'search', 'invalid', 'ai'],
    },
    tabs: {
      theme: 'unknown',
    },
    app: {
      themeMode: 'midnight',
      menuMode: 'orbit',
      locale: 'xx',
      themeColor: '999 0 0',
      borderRadius: -5,
      pageCacheMax: 0,
    },
  } as unknown as Partial<AppStoreState>

  const sanitized = sanitizeAppStoreState(dirty)
  assert.equal(sanitized.sider.width, 240)
  assert.equal(sanitized.sider.collapsedWidth, 60)
  assert.equal(sanitized.sider.theme, 'dark')
  assert.equal(sanitized.sider.showCollapse, true)
  assert.deepEqual(sanitized.header.widgets, ['search', 'ai'])
  assert.equal(sanitized.tabs.theme, 'block')
  assert.equal(sanitized.app.themeMode, 'light')
  assert.equal(sanitized.app.menuMode, 'vertical')
  assert.equal(sanitized.app.locale, 'zh_CN')
  assert.equal(sanitized.app.themeColor, '22 119 255')
  assert.equal(sanitized.app.borderRadius, 2)
  assert.equal(sanitized.app.pageCacheMax, 10)
})

test('sanitizeHeaderWidgets filters unknown and duplicate keys while preserving order', () => {
  assert.deepEqual(
    sanitizeHeaderWidgets([
      'theme',
      123,
      null,
      'search',
      'theme',
      'bogus',
      'ai',
    ]),
    ['theme', 'search', 'ai']
  )
})
