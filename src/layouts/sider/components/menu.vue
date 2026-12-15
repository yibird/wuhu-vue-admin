<template>
  <Scrollbar class="flex-1">
    <div
      @mouseenter.capture="onMenuMouseBoundaryCapture"
      @mouseleave.capture="onMenuMouseBoundaryCapture"
      @mouseover="onMenuHover"
      @mouseleave="cancelHoverPrefetch"
      @pointerdown="onMenuIntent"
      @focusin="onMenuIntent"
    >
      <a-menu
        :selected-keys="selectedKeys"
        :open-keys="menuOpenKeys"
        :inline-collapsed="inlineCollapsed"
        :items="items"
        :mode="mode"
        :theme="theme"
        :tooltip="menuTooltip"
        :trigger-sub-menu-action="triggerSubMenuAction"
        :motion="menuMotion"
        @open-change="onOpenChange"
        @click="onClick"
        class="border-none!"
      />
    </div>
  </Scrollbar>
</template>
<script lang="ts" setup>
import { useTabs } from '@/hooks'
import { useRoutePrefetch } from '@/router'
import { permissionStore } from '@/store'
import { Scrollbar } from '@/components/scrollbar'
import { renderIcon, renderMenus } from '@/utils'
import type { MenuProps } from './types'
import type { IMenu } from '#/config'

const { currentTab, openTab } = useTabs()
const permission = permissionStore()

const props = withDefaults(defineProps<MenuProps>(), {
  items: () => [],
  collapsed: false,
  mode: 'inline',
})

/**
 * 用户手动展开/收起的子菜单,路由变化时恢复为路由推导
 */
const openKeysOverride = ref<string[]>()

const isInlineCollapsed = computed(
  () => props.mode === 'inline' && props.collapsed
)
const inlineCollapsed = computed(() =>
  props.mode === 'inline' ? props.collapsed : undefined
)
const menuTooltip = computed(() =>
  isInlineCollapsed.value ? undefined : false
)
const triggerSubMenuAction = computed(() =>
  props.mode === 'inline' && !props.collapsed ? 'click' : 'hover'
)
const theme = computed(() => props.theme)

const COLLAPSE_MOTION_CLASS = 'ant-motion-collapse'
const COLLAPSE_FALLBACK_MS = 320
const menuTransitionCleanups = new WeakMap<Element, () => void>()

function cleanupCollapseMotion(el: Element, resetStyles = false) {
  const stop = menuTransitionCleanups.get(el)
  if (stop) {
    menuTransitionCleanups.delete(el)
    stop()
  }
  if (!resetStyles) return
  const node = el as HTMLElement
  node.classList.remove(COLLAPSE_MOTION_CLASS)
  node.style.height = ''
  node.style.opacity = ''
}

function finishCollapseOnTransitionEnd(node: HTMLElement, done: () => void) {
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    cleanupCollapseMotion(node)
    done()
  }
  const onEnd = (event: TransitionEvent) => {
    if (event.target === node && event.propertyName === 'height') {
      finish()
    }
  }
  const timer = setTimeout(finish, COLLAPSE_FALLBACK_MS)
  node.addEventListener('transitionend', onEnd)
  return () => {
    clearTimeout(timer)
    node.removeEventListener('transitionend', onEnd)
  }
}

/**
 * 展开态 inline 子菜单折叠动画
 *
 * 懒渲染的子菜单在首次展开时会与 v-show 同帧插入 DOM，若同步写入目标高度会跳过过渡；
 * 这里先提交 0px 初始帧，再于下一帧写入 scrollHeight，无需 force-sub-menu-render 也能平滑展开。
 */
const inlineCollapseMotion = {
  name: COLLAPSE_MOTION_CLASS,
  appear: true,
  css: false,
  onBeforeEnter(el: Element) {
    cleanupCollapseMotion(el)
    const node = el as HTMLElement
    node.classList.add(COLLAPSE_MOTION_CLASS)
    node.style.height = '0px'
    node.style.opacity = '0'
  },
  onEnter(el: Element, done: () => void) {
    const node = el as HTMLElement
    void node.offsetHeight
    let frameId: number | undefined
    let stopTransitionListener: (() => void) | undefined
    menuTransitionCleanups.set(node, () => {
      if (frameId !== undefined) cancelAnimationFrame(frameId)
      stopTransitionListener?.()
    })
    frameId = requestAnimationFrame(() => {
      frameId = undefined
      if (!node.isConnected) {
        cleanupCollapseMotion(node)
        done()
        return
      }
      stopTransitionListener = finishCollapseOnTransitionEnd(node, done)
      node.style.height = `${node.scrollHeight}px`
      node.style.opacity = '1'
    })
  },
  onAfterEnter(el: Element) {
    cleanupCollapseMotion(el, true)
  },
  onEnterCancelled(el: Element) {
    cleanupCollapseMotion(el, true)
  },
  onBeforeLeave(el: Element) {
    cleanupCollapseMotion(el)
    const node = el as HTMLElement
    node.classList.add(COLLAPSE_MOTION_CLASS)
    node.style.height = `${node.offsetHeight}px`
    node.style.opacity = '1'
  },
  onLeave(el: Element, done: () => void) {
    const node = el as HTMLElement
    void node.offsetHeight
    const stopTransitionListener = finishCollapseOnTransitionEnd(node, done)
    menuTransitionCleanups.set(node, stopTransitionListener)
    node.style.height = '0px'
    node.style.opacity = '0'
  },
  onAfterLeave(el: Element) {
    cleanupCollapseMotion(el, true)
  },
  onLeaveCancelled(el: Element) {
    cleanupCollapseMotion(el, true)
  },
}

const menuMotion = computed(() =>
  props.mode === 'inline' && !props.collapsed ? inlineCollapseMotion : undefined
)

/**
 * 展开态 inline 菜单的悬浮态完全由 CSS :hover 提供。
 * 拦截菜单项与子菜单上的 mouseenter/mouseleave 传播，避免 @v-c/menu 每次悬浮都更新
 * 整树共享的 menuContext.activeKey 并触发全部已挂载菜单项与子菜单全量重渲染。
 */
function onMenuMouseBoundaryCapture(event: MouseEvent) {
  if (props.mode !== 'inline' || props.collapsed) return
  const target = event.target as HTMLElement | null
  if (!target || target === event.currentTarget) return
  if (
    target.matches('.ant-menu-item, .ant-menu-submenu, .ant-menu-submenu-title')
  ) {
    event.stopPropagation()
  }
}

const { prefetchByMenuId } = useRoutePrefetch()

const HOVER_PREFETCH_DELAY_MS = 120
let hoverPrefetchTimer: ReturnType<typeof setTimeout> | undefined
let lastHoveredMenuId: string | undefined

function resolveMenuId(event: Event) {
  const target = event.target as HTMLElement | null
  const item = target?.closest<HTMLElement>('.ant-menu-item')
  return item?.dataset.menuId?.split('-').pop()
}

function cancelHoverPrefetch() {
  if (hoverPrefetchTimer !== undefined) {
    clearTimeout(hoverPrefetchTimer)
    hoverPrefetchTimer = undefined
  }
  lastHoveredMenuId = undefined
}

/**
 * 鼠标移入菜单项时增加悬停意图防抖，避免快速扫过侧边栏触发批量模块预取
 */
function onMenuHover(event: Event) {
  const menuId = resolveMenuId(event)
  if (!menuId) {
    cancelHoverPrefetch()
    return
  }
  if (menuId === lastHoveredMenuId) return
  cancelHoverPrefetch()
  lastHoveredMenuId = menuId
  hoverPrefetchTimer = setTimeout(() => {
    hoverPrefetchTimer = undefined
    prefetchByMenuId(menuId)
  }, HOVER_PREFETCH_DELAY_MS)
}

/**
 * 按下或键盘聚焦属于明确导航意图，立即预加载目标路由 chunk
 */
function onMenuIntent(event: Event) {
  const menuId = resolveMenuId(event)
  if (menuId) {
    cancelHoverPrefetch()
    prefetchByMenuId(menuId)
  }
}

onBeforeUnmount(cancelHoverPrefetch)

const items = computed(() => {
  return renderMenus(
    props.items,
    (item) => {
      return {
        key: item.id,
        label: item.title,
        title: item.title,
        disabled: item.disabled,
        icon: renderIcon(item.icon, { size: 22 }),
      }
    },
    // 目录(type 1)与菜单(type 2)参与侧边栏渲染,子页面(type 3)与权限按钮(type 4)不展示
    (item) => [1, 2].includes(item.type)
  )
})

const visibleMenuKeys = computed(() => {
  const keys = new Set<string>()
  const collectVisibleKeys = (menuItems: IMenu[]) => {
    for (const item of menuItems) {
      if ([1, 2].includes(item.type)) {
        keys.add(item.id)
      }
      if (item.children?.length) {
        collectVisibleKeys(item.children)
      }
    }
  }

  collectVisibleKeys(props.items ?? [])
  return keys
})

/**
 * 优先以最新菜单树中的层级为准，避免本地持久化的旧 Tab 残留过期 level
 */
const resolvedCurrentLevel = computed(() => {
  const current = currentTab.value
  if (!current) return undefined
  const menu =
    (current.menuId
      ? Reflect.get(permission.menuCache.idMap, current.menuId)
      : undefined) ?? Reflect.get(permission.menuCache.pathMap, current.path)
  return menu?.level ?? current.level
})

const activeMenuKey = computed(() => {
  const current = currentTab.value
  const level = resolvedCurrentLevel.value
  const routeKeys = [
    current?.menuId,
    ...(level?.split('-').reverse() ?? []),
  ].filter((key): key is string => Boolean(key))
  return (
    routeKeys.find((key) => visibleMenuKeys.value.has(key)) ??
    (props.selectedKey && visibleMenuKeys.value.has(props.selectedKey)
      ? props.selectedKey
      : undefined)
  )
})

const selectedKeys = computed(() =>
  activeMenuKey.value ? [activeMenuKey.value] : []
)

const routeOpenKeys = computed(() => {
  const level = resolvedCurrentLevel.value
  if (!level) return []
  return level
    .split('-')
    .slice(0, -1)
    .filter((key) => visibleMenuKeys.value.has(key))
})

const openKeys = computed(() => openKeysOverride.value ?? routeOpenKeys.value)
const menuOpenKeys = computed(() =>
  isInlineCollapsed.value ? undefined : openKeys.value
)

const onOpenChange: MenuProps['onOpenChange'] = (keys) => {
  if (isInlineCollapsed.value) return
  openKeysOverride.value = keys
}

const onClick: MenuProps['onClick'] = ({ key }) => {
  prefetchByMenuId(String(key))
  openTab(key)
  closeCollapsedPopup()
}

const closeCollapsedPopup = async () => {
  if (!isInlineCollapsed.value) return

  if (typeof document !== 'undefined') {
    ;(document.activeElement as HTMLElement | null)?.blur()
  }
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  await nextTick()
}

watch(resolvedCurrentLevel, () => {
  openKeysOverride.value = undefined
})

watch(
  () => props.expandedKeys,
  (val) => {
    openKeysOverride.value = val ? [...val] : undefined
  },
  { immediate: true }
)
</script>
