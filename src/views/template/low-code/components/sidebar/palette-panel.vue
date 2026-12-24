<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden">
    <div class="shrink-0 grid gap-8 border-0 b-b-1-secondary p-10 pb-8">
      <a-input
        v-model:value="keyword"
        placeholder="搜索组件名称或类型…"
        allow-clear
      >
        <template #prefix>
          <Icon name="i-lucide:search" :size="13" class="text-muted" />
        </template>
      </a-input>

      <div class="flex flex-wrap gap-6">
        <button
          class="lc-cat-chip"
          :class="{ 'is-active': activeCategory === 'all' }"
          type="button"
          @click="activeCategory = 'all'"
        >
          全部 ({{ totalCount }})
        </button>
        <button
          v-for="group in groups"
          :key="group.category"
          class="lc-cat-chip"
          :class="{ 'is-active': activeCategory === group.category }"
          type="button"
          @click="activeCategory = group.category"
        >
          {{ shortLabel(group.category) }}
        </button>
      </div>
    </div>

    <div class="min-h-0 flex-1 w-full overflow-hidden">
      <Scrollbar class="h-full" :classes="{ wrap: 'overflow-x-hidden!' }">
        <div class="w-full min-w-0 box-border p-10 pt-8">
          <WidgetCatalog
            :groups="filteredGroups"
            :dragging-type="paletteDragType"
            @select="designer.addNode($event)"
            @pointer-drag="handlePointerDrag"
          />
        </div>
      </Scrollbar>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'

import { componentRegistry, registryVersion } from '../../core'
import type { RegisteredComponent } from '../../core'
import {
  paletteDragType,
  startPalettePointerDrag,
  useDesignerContext,
} from '../../hooks'
import { MATERIAL_CATEGORY_ORDER, WidgetCatalog } from '../../config'
import type { WidgetCatalogGroup } from '../../config'

const designer = useDesignerContext()
const keyword = shallowRef('')
const activeCategory = shallowRef<string>('all')

function categoryRank(category: string): number {
  const idx = MATERIAL_CATEGORY_ORDER.indexOf(category)
  return idx >= 0 ? idx : MATERIAL_CATEGORY_ORDER.length
}

function shortLabel(category: string): string {
  const map: Record<string, string> = {
    容器布局: '容器',
    表单控件: '表单',
    数据展示: '展示',
    图表可视化: '图表',
    基础与功能: '基础',
    远程物料: '远程',
  }
  return map[category] ?? category
}

const groups = computed<WidgetCatalogGroup[]>(() => {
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

const totalCount = computed(() =>
  groups.value.reduce((acc, g) => acc + g.items.length, 0)
)

const filteredGroups = computed<WidgetCatalogGroup[]>(() => {
  const q = keyword.value.trim().toLowerCase()
  const base =
    activeCategory.value === 'all'
      ? groups.value
      : groups.value.filter((g) => g.category === activeCategory.value)
  if (!q) return base
  return base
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

function handlePointerDrag(type: string, event: PointerEvent) {
  startPalettePointerDrag(type, event, () => designer.addNode(type))
}
</script>

<style scoped lang="less">
.lc-cat-chip {
  padding: 4px 10px;
  font-size: 12px;
  line-height: 1.4;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: rgb(var(--w-bg-secondary));
  border: 1px solid transparent;
  border-radius: 6px;
  transition: all 140ms ease;

  &:hover {
    color: rgb(var(--w-color-primary));
  }

  &.is-active {
    font-weight: 600;
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 10%);
    border-color: rgb(var(--w-color-primary) / 28%);
  }
}
</style>
