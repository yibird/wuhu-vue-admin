<template>
  <div
    class="relative flex h-full overflow-visible shadow-sider b-r-1-[rgb(var(--w-sider-border-color))] z-[var(--w-sider-z-index)]"
  >
    <div
      class="flex flex-col w-78 overflow-hidden bg-[rgb(var(--w-sider-bg))] b-r-1-[border-regular]"
    >
      <Logo collapsed class="b-b-1-[border-regular]" />
      <div class="flex-1 py-10 flex flex-col gap-10">
        <div
          v-for="item in menus"
          :key="item.id"
          :data-active="rootId === item.id"
          :class="[
            'group relative mx-8 cursor-pointer select-none rounded-6 px-5 py-10 text-center outline-none transition-[color,background-color,box-shadow,transform] duration-300 ease-[var(--w-motion-ease-enter)] before:(pointer-events-none absolute -left-8 top-1/2 h-18 w-4 -translate-x-3 -translate-y-1/2 scale-y-40 rounded-r-4 bg-primary opacity-0 content-empty transition-[opacity,transform] duration-300 ease-[var(--w-motion-ease-enter)]) data-[active=true]:before:(translate-x-0 scale-y-100 opacity-100) hover:(-translate-y-1 bg-primary/10 text-primary) active:(translate-y-0 scale-96)',
            rootId === item.id
              ? 'bg-primary/10 text-primary'
              : 'text-[rgb(var(--w-sider-item-color))] bg-[rgb(var(--w-sider-item-bg))]',
          ]"
          @click="onClickMenu(item)"
        >
          <div
            v-if="item.icon"
            class="mb-6 text-center transition-[filter,transform] duration-300 ease-[var(--w-motion-ease-enter)] group-hover:scale-110"
            :class="{
              '-translate-y-1 scale-105 [filter:drop-shadow(0_3px_6px_rgb(var(--w-color-primary)_/_20%))]':
                rootId === item.id,
            }"
          >
            <Icon :name="item.icon" :size="20" />
          </div>
          <div class="text-xs text-center truncate">{{ item.title }}</div>
        </div>
      </div>
    </div>
    <a-layout-sider
      :collapsed="sider.collapsed"
      :width="sider.width"
      :collapsed-width="0"
      :theme="themeMode"
      data-testid="layout-sider"
      @update:collapsed="setCollapsed"
    >
      <div
        v-if="sider.showSearch"
        class="h-50 flex items-center justify-center b-b-1-[rgb(var(--w-sider-border-color))]"
      >
        <Search />
      </div>
      <Menu :items="activeRootMenuChildren" :theme="themeMode" />
    </a-layout-sider>
  </div>
</template>
<script lang="ts" setup>
import { firstLeafPath } from '@zhouchengfeng/okay'
import { useAppStore, usePermissionStore } from '@/store'
import { useTabs } from '@/hooks'
import { useTheme } from '@/theme'
import { useMenu } from '@/layouts/hooks'
import { Menu, Logo, Search } from './components'

import type { IMenu } from '#/config'

const { sider, setCollapsed } = useAppStore()
const { menus } = usePermissionStore()
const { openTab, currentTab } = useTabs()
const { activeRootMenuChildren } = useMenu()
const { themeMode } = useTheme()

const rootId = computed(() => currentTab.value?.rootId)

function findFirstVisibleMenu(list: IMenu[]): IMenu | undefined {
  for (const item of list) {
    if (item.type === 2) return item
    if (item.type === 1 && item.children?.length) {
      const found = findFirstVisibleMenu(item.children)
      if (found) return found
    }
  }
  return undefined
}

const onClickMenu = (item: IMenu) => {
  if (sider.value.collapsed) {
    setCollapsed(false)
  }
  const node =
    findFirstVisibleMenu(item.children ?? []) ??
    firstLeafPath(item.children ?? []).at(-1)
  if (!node) {
    if (item.path) openTab(item.id)
    return
  }
  openTab(node.id)
}
</script>
