<template>
  <div
    class="h-full min-h-0 grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden"
  >
    <div class="flex shrink-0 gap-4 border-0 b-b-1-secondary bg-container p-8">
      <button
        v-for="item in tabs"
        :key="item.key"
        class="lc-sidebar-tab"
        :class="{ 'is-active': activeTab === item.key }"
        type="button"
        @click="activeTab = item.key"
      >
        <Icon :name="item.icon" :size="14" />
        <span>{{ item.label }}</span>
      </button>
    </div>

    <PalettePanel v-show="activeTab === 'palette'" class="min-h-0" />
    <OutlineTree v-show="activeTab === 'outline'" class="min-h-0" />
  </div>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import { Icon } from '@/components/icon'
import OutlineTree from './outline-tree.vue'
import PalettePanel from './palette-panel.vue'

type SidebarTab = 'palette' | 'outline'

const tabs: { key: SidebarTab; label: string; icon: string }[] = [
  { key: 'palette', label: '物料库', icon: 'i-lucide:blocks' },
  { key: 'outline', label: '大纲树', icon: 'i-lucide:list-tree' },
]

const activeTab = shallowRef<SidebarTab>('palette')
</script>

<style scoped lang="less">
.lc-sidebar-tab {
  display: inline-flex;
  flex: 1;
  gap: 6px;
  align-items: center;
  justify-content: center;
  height: 34px;
  font-size: 13px;
  font-weight: 500;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px;
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    color: rgb(var(--w-text-main));
    background: rgb(var(--w-bg-hover));
  }

  &.is-active {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 8%);
    border-color: rgb(var(--w-color-primary) / 22%);
  }
}
</style>
