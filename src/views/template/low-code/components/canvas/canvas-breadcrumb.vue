<template>
  <footer
    class="flex-between-center shrink-0 border-0 b-t-1-secondary bg-container px-12 py-5 text-xs"
  >
    <nav
      class="flex-y-center min-w-0 gap-2 overflow-x-auto"
      aria-label="组件路径"
    >
      <button
        class="lc-crumb-item"
        :class="{ 'is-active': !crumbs.length }"
        type="button"
        @click="designer.clearSelection()"
      >
        <Icon name="i-lucide:file" :size="12" />
        <span>{{ designer.activePageMeta.value.name }}</span>
      </button>

      <template v-for="(item, index) in crumbs" :key="item.id">
        <Icon
          name="i-lucide:chevron-right"
          :size="12"
          class="shrink-0 text-muted"
        />
        <button
          class="lc-crumb-item"
          :class="{ 'is-active': index === crumbs.length - 1 }"
          type="button"
          @click="designer.select(item.id)"
          @pointerenter="designer.hoveredId.value = item.id"
          @pointerleave="designer.hoveredId.value = undefined"
        >
          <Icon :name="item.icon" :size="12" />
          <span class="truncate">{{ item.label }}</span>
        </button>
      </template>
    </nav>

    <div class="ml-8 flex shrink-0 items-center gap-10 text-11px text-muted">
      <span>{{ nodeCount }} 节点</span>
      <span
        >{{ designer.deviceSize.value.width }}×{{
          designer.deviceSize.value.height
        }}</span
      >
    </div>
  </footer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'
import { componentRegistry } from '../../core/registry'
import { useDesignerContext } from '../../hooks'

const designer = useDesignerContext()

const nodeCount = computed(() => designer.activeDoc.value.size)

const crumbs = computed(() => {
  const primaryId = designer.primarySelectedId.value
  if (!primaryId) return []
  const doc = designer.activeDoc.value
  doc.structureVersion.value
  return doc.getPath(primaryId).map((id) => {
    const node = doc.getNode(id)
    const def = node ? componentRegistry.getDefinition(node.type) : undefined
    return {
      id,
      label: node?.name || def?.title || node?.type || id,
      icon: def?.icon ?? 'i-lucide:box',
    }
  })
})
</script>

<style scoped lang="less">
.lc-crumb-item {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  max-width: 140px;
  padding: 2px 6px;
  font-size: 11px;
  color: rgb(var(--w-text-secondary));
  white-space: nowrap;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 4px;
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 8%);
  }

  &.is-active {
    font-weight: 600;
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 8%);
  }
}
</style>
