import { defineStore, storeToRefs } from 'pinia'
import { nextTick } from 'vue'
import { permissionStore } from '../permission'
import { deduplicatedStorage } from '../storage'
import { canCloseTab } from './guard'
import {
  getTabIndex,
  menuToTab,
  sanitizePersistedTabs,
  sortPinTabs,
  toRouteTab,
  toRouteTabKey,
} from './util'
import type { IMenu, TabOption } from '#/config'
import type { ITab, TabStoreState, TabTarget, TabCloseSource } from './types'

const initialState = (): TabStoreState => ({
  tabs: [],
  activeKey: undefined,
  excludes: [],
})

export const tabsStore = defineStore('wuhu-vue-admin:tabs', {
  state: initialState,
  persist: {
    pick: ['tabs'],
    storage: deduplicatedStorage,
    afterHydrate: ({ store }) => {
      store.tabs = sanitizePersistedTabs(
        store.tabs,
        store.homeTab?.key,
        store.homeTab?.path
      )
    },
  },
  getters: {
    /**
     * 获取首页Tab
     * @returns 首页Tab
     */
    homeTab() {
      const { flatRoutes } = permissionStore()
      if (flatRoutes.length === 0) return
      const homeMenu = flatRoutes.find((item) => item.home)
      if (homeMenu) return menuToTab(homeMenu)
      const menu = flatRoutes[0]
      if (!menu) return
      return menuToTab(menu)
    },
    /**
     * 当前选中的 Tab
     * @returns activeKey 为 undefined 时返回首页 Tab,未匹配到 Tab 时返回 undefined
     */
    currentTab(): ITab | undefined {
      if (!this.activeKey) return this.homeTab
      return this.tabs.find((item) => item.key === this.activeKey)
    },
    /**
     * 全部 Tab,由首页虚拟 Tab 与已打开的 Tab 组成
     * @returns Tab 列表,首页 Tab 始终位于首位
     */
    allTabs(): ITab[] {
      if (!this.homeTab) return this.tabs
      return [this.homeTab, ...this.tabs]
    },
  },
  actions: {
    /**
     * 打开 Tab,已存在则直接选中,不存在则根据菜单新增后选中
     *
     * @param target Tab 操作目标
     * - string：Tab key
     * - number：Tab 下标
     * - ITab：Tab项，通过Tab key 定位对应 Tab
     * @returns 是否已打开
     */
    openTab(target: TabTarget) {
      // 通过下标方式打开tab,属于站内切换
      if (typeof target === 'number') {
        if (target < 0 || target >= this.tabs.length) return false
        this.changeTab(target)
        return true
      }

      const { menuCache } = permissionStore()

      // 通过key打开tab
      if (typeof target === 'string') {
        // 首页 Tab 为虚拟 Tab,不加入 tabs 列表
        if (this.homeTab && target === this.homeTab.key) {
          this.openHomeTab()
          return true
        }
        const exists = this.tabs.find((tab) => tab.key === target)
        // 如果tab不存在,则根据key从菜单列表中查询
        const menu = exists ? undefined : Reflect.get(menuCache.idMap, target)
        const tab = exists ?? (menu && menu.path ? menuToTab(menu) : undefined)
        if (!tab) return false
        if (!exists) {
          this.tabs.push(tab)
          if (tab.pin) this.tabs = sortPinTabs(this.tabs)
        }
        this.changeTab(tab)
        return true
      }

      // 通过对象方式打开tab
      if (this.homeTab && target.key === this.homeTab.key) {
        this.openHomeTab()
        return true
      }
      const exists = this.tabs.find((tab) => tab.key === target.key)
      const menu = exists
        ? undefined
        : Reflect.get(menuCache.pathMap, target.path)
      const tab = exists ?? (menu && menu.path ? menuToTab(menu) : undefined)
      if (!tab) return false
      if (!exists) {
        this.tabs.push(tab)
        if (tab.pin) this.tabs = sortPinTabs(this.tabs)
      }
      this.changeTab(tab)
      return true
    },

    /**
     * 打开路由 Tab
     *
     * 用于不以菜单为入口的页面(例如隐藏子页面),同一 path 下 query 不同会各自占用一个 Tab
     *
     * @param option 路由 Tab 参数
     * @returns 是否已打开
     */
    openRouteTab(option: TabOption) {
      const key = toRouteTabKey(option.path, option.query)
      if (
        this.homeTab &&
        (key === this.homeTab.key || key === this.homeTab.path)
      ) {
        this.openHomeTab()
        return true
      }
      const exists = this.tabs.find((tab) => tab.key === key)
      const { menuCache } = permissionStore()
      const menu = exists
        ? undefined
        : (Reflect.get(menuCache.pathMap, option.path) as IMenu | undefined)
      if (exists) {
        exists.title = option.title ?? exists.title
      }
      const tab = exists ?? toRouteTab(option, menu)
      if (!exists) {
        this.tabs.push(tab)
        if (tab.pin) this.tabs = sortPinTabs(this.tabs)
      }
      this.changeTab(tab)
      return true
    },

    /**
     * 打开首页 Tab
     */
    openHomeTab() {
      if (!this.homeTab) return
      this.changeTab(this.homeTab)
    },

    /**
     * 根据target选中 Tab,target为undefined时则选中homeTab
     * @param target Tab 操作目标
     * - undefined: 选中首页
     * - string：Tab key
     * - number：Tab 下标
     * - ITab：Tab项，通过Tab key 定位对应 Tab
     */
    changeTab(target?: TabTarget) {
      let nextKey: string | undefined
      if (typeof target === 'undefined') {
        nextKey = this.homeTab?.key
      } else if (typeof target === 'number') {
        nextKey = this.tabs[target]?.key
      } else if (typeof target === 'string') {
        nextKey = target
      } else {
        nextKey = target.key
      }
      // 首页 Tab 为虚拟 Tab,activeKey 为 undefined 时表示选中首页
      if (nextKey && nextKey === this.homeTab?.key) nextKey = undefined
      if (nextKey && !this.tabs.some((tab) => tab.key === nextKey)) return
      if (nextKey === this.activeKey) return
      this.activeKey = nextKey
    },

    /**
     * 关闭 Tab,关闭的是当前选中 Tab 时自动选中其左侧 Tab(无左侧 Tab 时回到首页)
     *
     * 关闭前会执行页面组件注册的关闭守卫,守卫返回 false 时保留该 Tab。
     * 固定 Tab 不可关闭。
     *
     * @param target Tab 操作目标
     * - string：Tab key
     * - number：Tab 下标
     * - ITab：Tab项，通过Tab key 定位对应 Tab
     * @returns 是否已关闭
     */
    async closeTab(target: TabTarget) {
      const index = getTabIndex(this.tabs, target)
      const tab = this.tabs[index]
      if (index === -1 || !tab || tab.pin) return false
      if (!(await canCloseTab(tab, 'single'))) return false

      // await 期间 tabs 可能发生变化，必须按 key 重新定位并再次校验 pin 状态
      const currentIndex = this.tabs.findIndex((item) => item.key === tab.key)
      const currentTab = this.tabs[currentIndex]
      if (currentIndex === -1 || !currentTab || currentTab.pin) return false

      const wasActive = currentTab.key === this.activeKey
      this.tabs.splice(currentIndex, 1)
      // 仅当关闭的是当前选中 Tab 时切换选中项,下标 0 时回退到首页
      if (wasActive) {
        this.activeKey =
          currentIndex > 0 ? this.tabs[currentIndex - 1]?.key : undefined
      }
      return true
    },

    /**
     * 关闭当前选中的 Tab,并选中其左侧 Tab(无左侧 Tab 时回到首页)
     *
     * @returns 是否已关闭
     */
    async closeCurrentTab() {
      if (!this.activeKey) return false
      return this.closeTab(this.activeKey)
    },

    /**
     * 批量关闭 Tab,逐个执行页面组件注册的关闭守卫,被守卫拒绝的 Tab 保留
     *
     * 固定 Tab 与关闭范围外的 Tab 不参与关闭,也不会触发守卫
     *
     * @param source 关闭来源,用于守卫上下文
     * @param match 判断 Tab 是否在关闭范围内
     * @returns 是否有 Tab 被关闭
     */
    async closeTabs(
      source: TabCloseSource,
      match: (tab: ITab, index: number) => boolean
    ) {
      const candidates = this.tabs.filter(
        (tab, index) => !tab.pin && match(tab, index)
      )
      if (candidates.length === 0) return false

      const closedKeys = new Set<string>()
      for (const tab of candidates) {
        if (await canCloseTab(tab, source)) {
          closedKeys.add(tab.key)
        }
      }
      if (closedKeys.size === 0) return false

      // 仅从当前 tabs 移除确认关闭且仍未固定的项，避免覆盖 await 期间新打开的标签
      const nextTabs = this.tabs.filter(
        (tab) => tab.pin || !closedKeys.has(tab.key)
      )
      if (nextTabs.length === this.tabs.length) return false

      const activeClosed =
        Boolean(this.activeKey) &&
        !nextTabs.some((tab) => tab.key === this.activeKey)
      this.tabs = nextTabs
      if (activeClosed) this.changeTab(undefined)
      return true
    },

    /**
     * 关闭目标 Tab（默认当前 Tab）左侧的全部 Tab,固定 Tab 不参与关闭
     */
    async closeLeftTabs(target?: TabTarget) {
      const anchor = target ?? this.activeKey
      if (anchor === undefined) return false
      const index = getTabIndex(this.tabs, anchor)
      if (index <= 0) return false
      return this.closeTabs('left', (_, i) => i < index)
    },

    /**
     * 关闭目标 Tab（默认当前 Tab）右侧的全部 Tab,固定 Tab 不参与关闭
     */
    async closeRightTabs(target?: TabTarget) {
      const anchor = target ?? this.activeKey
      if (anchor === undefined) {
        return this.closeTabs('right', () => true)
      }
      const index = getTabIndex(this.tabs, anchor)
      if (index === -1 || index === this.tabs.length - 1) return false
      return this.closeTabs('right', (_, i) => i > index)
    },

    /**
     * 关闭除目标 Tab（默认当前 Tab）外的全部 Tab,固定 Tab 不参与关闭
     */
    async closeOtherTabs(target?: TabTarget) {
      const anchor = target ?? this.activeKey
      if (anchor === undefined) {
        return this.closeTabs('other', () => true)
      }
      const index = getTabIndex(this.tabs, anchor)
      if (index === -1) return false
      return this.closeTabs('other', (_, i) => i !== index)
    },

    /**
     * 关闭全部 Tab(固定 Tab 除外),并回到首页
     */
    async closeAllTabs() {
      return this.closeTabs('all', () => true)
    },

    /**
     * 固定 Tab,固定后排列在未固定 Tab 前面
     * @param target Tab 操作目标
     * - string：Tab key
     * - number：Tab 下标
     * - ITab：Tab项，通过Tab key 定位对应 Tab
     */
    pinTab(target: TabTarget) {
      this.togglePinTab(target, true)
    },

    /**
     * 取消固定 Tab
     * @param target Tab 操作目标
     * - string：Tab key
     * - number：Tab 下标
     * - ITab：Tab项，通过Tab key 定位对应 Tab
     */
    unpinTab(target: TabTarget) {
      this.togglePinTab(target, false)
    },

    /**
     * 切换 Tab 的固定状态,并将固定 Tab 重新排列到前面
     * @param target Tab 操作目标
     * - string：Tab key
     * - number：Tab 下标
     * - ITab：Tab项，通过Tab key 定位对应 Tab
     * @param pin 指定固定状态,不传时对当前状态取反
     */
    togglePinTab(target: TabTarget, pin?: boolean) {
      const index = getTabIndex(this.tabs, target)
      const tab = this.tabs[index]
      if (!tab) return
      const nextPin = pin ?? !tab.pin
      if (tab.pin === nextPin) return
      tab.pin = nextPin
      this.tabs = sortPinTabs(this.tabs)
    },

    /**
     * 对 Tab 列表排序,固定 Tab 始终排在未固定 Tab 前面,并保持各自原有顺序
     */
    sortTabs() {
      this.tabs = sortPinTabs(this.tabs)
    },

    /**
     * 根据操作目标获取 Tab 项
     * @param target Tab 操作目标
     * @returns 匹配到的 Tab,未匹配到时返回 undefined
     */
    _getTab(target: TabTarget) {
      if (typeof target === 'number') return this.tabs[target]
      const key = typeof target === 'string' ? target : target.key
      // 首页为虚拟 Tab,不存在于 tabs 列表中
      if (key === this.homeTab?.key) return this.homeTab
      return this.tabs.find((tab) => tab.key === key)
    },

    /**
     * 刷新指定的 Tab
     * - 目标为当前选中 Tab：先卸载页面,再重新挂载
     * - 目标为其他 Tab：仅丢弃其 KeepAlive 缓存,下次进入时重新创建
     * @param target Tab 操作目标
     * - string：Tab key
     * - number：Tab 下标
     * - ITab：Tab项，通过Tab key 定位对应 Tab
     */
    async refreshTab(target: TabTarget) {
      const tab = this._getTab(target)
      if (!tab?.componentName) return
      // 1.临时排除目标页面,使其卸载时不会重新写入 KeepAlive 缓存
      if (!this.excludes.includes(tab.componentName)) {
        this.excludes = [...this.excludes, tab.componentName]
      }
      await nextTick()
      this.excludes = this.excludes.filter((name) => name !== tab.componentName)
    },

    /**
     * 刷新当前选中的 Tab
     */
    async refreshCurrentTab() {
      const tab = this.currentTab
      if (!tab) return
      await this.refreshTab(tab)
    },
  },
})
export const useTabsStore = () => {
  const store = tabsStore()
  return { ...store, ...storeToRefs(store) }
}
