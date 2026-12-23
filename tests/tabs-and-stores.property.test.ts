import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createPinia, setActivePinia } from 'pinia'
import { fontOptions, getFontFamilyOption } from '@/config/fonts'
import { FONT_FAMILY } from '@/constants'
import { parseAppConfig } from '@/layouts/preferences/hooks/config-schema'
import { createDeduplicatedStorage } from '@/store/storage'
import { permissionStore } from '@/store/permission/store'
import { registerTabCloseGuard } from '@/store/tabs/guard'
import { tabsStore } from '@/store/tabs/store'
import {
  sanitizePersistedTabs,
  sortPinTabs,
  toRouteTab,
} from '@/store/tabs/util'
import { runAfterTwoFrames, toRoutePath } from '@/hooks/useTabs'
import type { AppStoreState } from '@/store/app/types'
import type { IMenu } from '#/config'
import { forAll, forAllAsync } from './property.ts'

const SAMPLE_MENUS: IMenu[] = [
  {
    id: '11',
    type: 2,
    title: '首页',
    path: '/dashboard/analysis',
    home: true,
    fixed: true,
  },
  { id: '12', type: 2, title: '工作台', path: '/dashboard/workbench' },
  { id: '21', type: 2, title: '用户管理', path: '/sys/user/list' },
  { id: '22', type: 2, title: '角色管理', path: '/sys/role/list', fixed: true },
  { id: '23', type: 2, title: '菜单管理', path: '/sys/menu/list' },
  { id: '31', type: 3, title: '用户详情', path: '/sys/user/detail' },
]

function assertTabInvariants(store: ReturnType<typeof tabsStore>) {
  const home = store.homeTab
  const keys = new Set<string>()
  let seenUnpinned = false

  for (const tab of store.tabs) {
    assert.ok(!keys.has(tab.key), `Duplicate tab key: ${tab.key}`)
    keys.add(tab.key)
    if (home) {
      assert.notEqual(tab.key, home.key, 'Home tab must remain virtual')
    }
    if (tab.pin) {
      assert.equal(
        seenUnpinned,
        false,
        'Pinned tabs must precede unpinned tabs'
      )
    } else {
      seenUnpinned = true
    }
  }

  if (store.activeKey !== undefined) {
    assert.ok(
      keys.has(store.activeKey),
      `activeKey (${store.activeKey}) must exist in tabs[]`
    )
  }
}

describe('Tabs & Store invariants (stateful property tests + hydration fuzzing)', () => {
  it('Commit c9f1c28: toRoutePath always prefixes external URLs with / and preserves internal paths', () => {
    forAll(
      { name: 'toRoutePath', seed: 501, trials: 150 },
      (rng) => {
        const external = rng.bool()
        const slug = rng.string(2, 10, 'abcdefghijklmnopqrstuvwxyz0123456789-')
        const path = external
          ? `${rng.pick(['http://', 'https://'])}${slug}.example.com/view`
          : `/${slug}/index`
        return { external, path }
      },
      ({ external, path }) => {
        const result = toRoutePath(path)
        assert.ok(result.startsWith('/'))
        assert.equal(result, external ? `/${path}` : path)
      }
    )
  })

  it('Commit 5042800: runAfterTwoFrames cancels cleanly at frame 0, frame 1, or fires after frame 2', () => {
    forAll(
      { name: 'runAfterTwoFrames', seed: 502, trials: 100 },
      (rng) =>
        rng.pick([
          'cancel-before-1',
          'cancel-between-1-2',
          'complete',
        ] as const),
      (mode) => {
        let nextId = 1
        const queue = new Map<number, FrameRequestCallback>()
        const origRaf = globalThis.requestAnimationFrame
        const origCancel = globalThis.cancelAnimationFrame

        globalThis.requestAnimationFrame = (cb) => {
          const id = nextId++
          queue.set(id, cb)
          return id
        }
        globalThis.cancelAnimationFrame = (id) => {
          queue.delete(id)
        }

        try {
          let fired = 0
          const cancel = runAfterTwoFrames(() => {
            fired += 1
          })

          if (mode === 'cancel-before-1') {
            cancel()
            for (const cb of queue.values()) cb(0)
            assert.equal(fired, 0)
            assert.equal(queue.size, 0)
          } else if (mode === 'cancel-between-1-2') {
            const first = [...queue.entries()][0]!
            queue.delete(first[0])
            first[1](16)
            assert.equal(fired, 0)
            assert.equal(queue.size, 1)
            cancel()
            assert.equal(queue.size, 0)
            for (const cb of queue.values()) cb(32)
            assert.equal(fired, 0)
          } else {
            const first = [...queue.entries()][0]!
            queue.delete(first[0])
            first[1](16)
            const second = [...queue.entries()][0]!
            queue.delete(second[0])
            second[1](32)
            assert.equal(fired, 1)
          }
        } finally {
          globalThis.requestAnimationFrame = origRaf
          globalThis.cancelAnimationFrame = origCancel
        }
      }
    )
  })

  it('Invariants D1-D4: randomized 40-step tab state machine preserves all invariants', async () => {
    await forAllAsync(
      { name: 'tabs-state-machine', seed: 503, trials: 80 },
      (rng) =>
        Array.from({ length: 40 }, () => ({
          op: rng.pick([
            'openId',
            'openRoute',
            'openHome',
            'changeInvalid',
            'togglePin',
            'close',
            'closeCurrent',
            'closeLeft',
            'closeRight',
            'closeOther',
            'closeAll',
          ] as const),
          menuId: rng.pick(['11', '12', '21', '22', '23', '31', '999']),
          queryId: String(rng.int(1, 3)),
        })),
      async (ops) => {
        setActivePinia(createPinia())
        const perm = permissionStore()
        perm.setMenus(SAMPLE_MENUS)
        const tabs = tabsStore()

        for (const step of ops) {
          switch (step.op) {
            case 'openId':
              tabs.openTab(step.menuId)
              break
            case 'openRoute':
              tabs.openRouteTab({
                path:
                  step.menuId === '11'
                    ? '/dashboard/analysis'
                    : '/sys/user/detail',
                query: step.menuId === '11' ? undefined : { id: step.queryId },
              })
              break
            case 'openHome':
              tabs.openHomeTab()
              break
            case 'changeInvalid':
              tabs.changeTab('non-existent-key')
              break
            case 'togglePin':
              if (tabs.tabs.length > 0) {
                tabs.togglePinTab(tabs.tabs[tabs.tabs.length - 1]!.key)
              }
              break
            case 'close':
              if (tabs.tabs.length > 0) {
                await tabs.closeTab(tabs.tabs[0]!.key)
              }
              break
            case 'closeCurrent':
              await tabs.closeCurrentTab()
              break
            case 'closeLeft':
              await tabs.closeLeftTabs()
              break
            case 'closeRight':
              await tabs.closeRightTabs()
              break
            case 'closeOther':
              await tabs.closeOtherTabs()
              break
            case 'closeAll':
              await tabs.closeAllTabs()
              break
          }
          assertTabInvariants(tabs)
        }

        // Verify toRouteTab keeps keepAlive default true
        const routeTab = toRouteTab({
          path: '/sys/user/detail',
          query: { id: '1' },
        })
        assert.equal(routeTab.keepAlive, true)
      }
    )
  })

  it('Invariant D1 (TOCTOU): concurrent tab open & pin during async close guard never lose new or pinned tabs', async () => {
    setActivePinia(createPinia())
    permissionStore().setMenus(SAMPLE_MENUS)
    const tabs = tabsStore()
    tabs.openTab('12')
    tabs.openTab('21')

    // 1. Concurrent closeAllTabs while user opens '23' mid-modal
    let resolveGuard1!: (allow: boolean) => void
    let markEntered1!: () => void
    const entered1 = new Promise<void>((resolve) => {
      markEntered1 = resolve
    })
    const unregister1 = registerTabCloseGuard('21', () => {
      markEntered1()
      return new Promise<boolean>((resolve) => {
        resolveGuard1 = resolve
      })
    })
    try {
      const closePromise = tabs.closeAllTabs()
      await entered1
      tabs.openTab('23')
      resolveGuard1(true)
      await closePromise

      assert.ok(
        tabs.tabs.some((t) => t.key === '23'),
        'Tab opened during async close guard must NOT be overwritten'
      )
      assertTabInvariants(tabs)
    } finally {
      unregister1()
    }

    // 2. Concurrent closeTab while user pins the target tab mid-modal
    tabs.openTab('21')
    let resolveGuard2!: (allow: boolean) => void
    let markEntered2!: () => void
    const entered2 = new Promise<void>((resolve) => {
      markEntered2 = resolve
    })
    const unregister2 = registerTabCloseGuard('21', () => {
      markEntered2()
      return new Promise<boolean>((resolve) => {
        resolveGuard2 = resolve
      })
    })
    try {
      const singleClose = tabs.closeTab('21')
      await entered2
      tabs.togglePinTab('21', true)
      resolveGuard2(true)
      const closed = await singleClose
      assert.equal(closed, false, 'Pinned tab must not close after await')
      assert.ok(tabs.tabs.some((t) => t.key === '21' && t.pin))
      assertTabInvariants(tabs)
    } finally {
      unregister2()
    }
  })

  it('Commit 757dbc0 & Invariant E1: hydration sanitizers & config-schema reject corrupt JSON without throwing or mutating constants', () => {
    const originalFontLabels = fontOptions.map((f) => f.label)
    const originalFirstStack = fontOptions[0]!.stack

    const baseConfig: AppStoreState = {
      sider: {
        show: true,
        theme: 'dark',
        fixed: false,
        width: 240,
        collapsed: false,
        collapsedWidth: 60,
        showLogo: true,
        showSearch: true,
        showAdvancedNav: true,
      },
      header: {
        show: true,
        fixed: true,
        showBreadcrumb: true,
        showBreadCrumbIcon: true,
        widgets: ['search'],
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

    // Invalid themeColor formats must be rejected
    for (const badColor of [
      '#ff0000',
      'rgb(1,2,3)',
      '256 0 0',
      '10 20',
      'abc',
    ]) {
      assert.throws(() =>
        parseAppConfig({ app: { themeColor: badColor } }, baseConfig)
      )
    }

    // Valid RGB triplets must succeed
    forAll(
      { name: 'valid-rgb-config', seed: 504, trials: 100 },
      (rng) => `${rng.int(0, 255)} ${rng.int(0, 255)} ${rng.int(0, 255)}`,
      (color) => {
        const parsed = parseAppConfig(
          { app: { themeColor: color } },
          baseConfig
        )
        assert.equal(parsed.app.themeColor, color)
      }
    )

    // Fuzz sanitizePersistedTabs with corrupt shapes
    forAll(
      { name: 'sanitizePersistedTabs', seed: 505, trials: 150 },
      (rng) =>
        rng.pick<unknown>([
          null,
          undefined,
          'corrupt',
          42,
          {},
          [
            null,
            {},
            { key: 123, path: '/a' },
            { key: '11', path: '/dashboard/analysis' },
          ],
          [
            { key: 'a', path: '/a', title: 'A', pin: false },
            { key: 'b', path: '/b', title: 'B', pin: true },
            { key: 'a', path: '/a2', title: 'Dup', pin: true },
          ],
        ]),
      (raw) => {
        const sanitized = sanitizePersistedTabs(
          raw,
          '11',
          '/dashboard/analysis'
        )
        assert.deepEqual(sanitized, sortPinTabs(sanitized))
        const keys = new Set(sanitized.map((t) => t.key))
        assert.equal(keys.size, sanitized.length)
        assert.ok(!keys.has('11'))
      }
    )

    // Deduplicated storage skips redundant identical writes
    let writeCount = 0
    const backing = new Map<string, string>()
    const storage = createDeduplicatedStorage({
      getItem: (k) => backing.get(k) ?? null,
      setItem: (k, v) => {
        writeCount += 1
        backing.set(k, v)
      },
    })
    storage.setItem('tabs', '[]')
    storage.setItem('tabs', '[]')
    storage.setItem('tabs', '[]')
    assert.equal(writeCount, 1)
    storage.setItem('tabs', '[{"key":"1"}]')
    assert.equal(writeCount, 2)

    // fontOptions constants remained untouched
    assert.deepEqual(
      fontOptions.map((f) => f.label),
      originalFontLabels
    )
    assert.equal(fontOptions[0]!.stack, originalFirstStack)
  })
})
