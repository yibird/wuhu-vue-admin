<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden">
    <div class="shrink-0 p-10 pb-6">
      <a-input
        v-model:value="keyword"
        placeholder="搜索组件名称或类型…"
        allow-clear
      >
        <template #prefix>
          <Icon name="i-lucide:search" :size="13" class="text-muted" />
        </template>
      </a-input>
    </div>

    <div class="min-h-0 flex-1 w-full">
      <Scrollbar class="h-full">
        <div class="min-w-0 grid gap-10 p-10 pt-4">
          <section
            v-for="group in filteredGroups"
            :key="group.category"
            class="grid gap-6"
          >
            <button
              class="lc-palette-heading"
              type="button"
              @click="toggleCategory(group.category)"
            >
              <span class="flex-y-center gap-6">
                <span class="font-600">{{ group.category }}</span>
                <span class="text-11px text-muted">{{
                  group.items.length
                }}</span>
              </span>
              <Icon
                :name="
                  collapsed.has(group.category)
                    ? 'i-lucide:chevron-right'
                    : 'i-lucide:chevron-down'
                "
                :size="14"
              />
            </button>

            <div
              v-show="!collapsed.has(group.category)"
              class="grid grid-cols-2 gap-6"
            >
              <button
                v-for="item in group.items"
                :key="item.definition.type"
                class="lc-palette-item"
                type="button"
                draggable="true"
                :title="item.definition.description || item.definition.title"
                @click="designer.addNode(item.definition.type)"
                @dragstart="startPaletteDrag(item.definition.type, $event)"
                @dragend="endPaletteDrag"
              >
                <span class="lc-palette-item__icon">
                  <Icon
                    :name="item.definition.icon ?? 'i-lucide:box'"
                    :size="15"
                  />
                </span>
                <span class="lc-palette-item__title">
                  {{ item.definition.title }}
                </span>
                <span
                  v-if="item.bundle"
                  class="lc-palette-item__dot"
                  :class="`is-${item.state.value.status}`"
                  :title="statusTip(item.state.value.status)"
                />
              </button>
            </div>
          </section>

          <a-empty
            v-if="!filteredGroups.length"
            :image="Empty.PRESENTED_IMAGE_SIMPLE"
            description="未找到匹配物料"
          />
        </div>
      </Scrollbar>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Empty } from 'antdv-next'
import { computed, shallowRef } from 'vue'
import { Icon, Scrollbar } from '@/components'
import { MATERIAL_CATEGORY_ORDER } from '../../core/materials'
import { componentRegistry, registryVersion } from '../../core/registry'
import type { MaterialStatus, RegisteredComponent } from '../../core/registry'
import {
  endPaletteDrag,
  startPaletteDrag,
  useDesignerContext,
} from '../../hooks'

const designer = useDesignerContext()
const keyword = shallowRef('')
const collapsed = shallowRef(new Set<string>())

function categoryRank(category: string): number {
  const idx = MATERIAL_CATEGORY_ORDER.indexOf(category)
  return idx >= 0 ? idx : MATERIAL_CATEGORY_ORDER.length
}

const groups = computed(() => {
  registryVersion.value
  const map = new Map<string, RegisteredComponent[]>()
  for (const item of componentRegistry.list()) {
    const list = map.get(item.definition.category) ?? []
    list.push(item)
    map.set(item.definition.category, list)
  }
  return [...map.entries()]
    .map(([category, items]) => ({ category, items }))
    .sort((a, b) => categoryRank(a.category) - categoryRank(b.category))
})

const filteredGroups = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return groups.value
  return groups.value
    .map((group) => ({
      category: group.category,
      items: group.items.filter(
        (item) =>
          item.definition.title.toLowerCase().includes(q) ||
          item.definition.type.toLowerCase().includes(q) ||
          item.definition.description?.toLowerCase().includes(q)
      ),
    }))
    .filter((group) => group.items.length > 0)
})

function toggleCategory(category: string) {
  const next = new Set(collapsed.value)
  if (next.has(category)) next.delete(category)
  else next.add(category)
  collapsed.value = next
}

function statusTip(status: MaterialStatus) {
  if (status === 'ready') return '远程物料已就绪'
  if (status === 'loading') return '加载中'
  if (status === 'error') return '加载失败'
  return '远程物料（拖入画布后按需加载）'
}
</script>

<style scoped lang="less">
.lc-palette-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 4px 2px;
  font-size: 12px;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;

  &:hover {
    color: rgb(var(--w-text-main));
  }
}

.lc-palette-item {
  position: relative;
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
  padding: 7px 8px;
  cursor: grab;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 7px;
  transition:
    border-color 140ms ease,
    background-color 140ms ease;

  &:hover {
    background: rgb(var(--w-color-primary) / 4%);
    border-color: rgb(var(--w-color-primary) / 45%);
  }

  &:active {
    cursor: grabbing;
  }
}

.lc-palette-item__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: rgb(var(--w-color-primary));
  background: rgb(var(--w-color-primary) / 8%);
  border-radius: 5px;
}

.lc-palette-item__title {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
  color: rgb(var(--w-text-regular));
  white-space: nowrap;
}

.lc-palette-item__dot {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 6px;
  height: 6px;
  border-radius: 50%;

  &.is-idle {
    background: rgb(var(--w-text-muted));
  }

  &.is-loading {
    background: rgb(var(--w-color-warning));
  }

  &.is-ready {
    background: rgb(var(--w-color-success));
  }

  &.is-error {
    background: rgb(var(--w-color-error));
  }
}
</style>
