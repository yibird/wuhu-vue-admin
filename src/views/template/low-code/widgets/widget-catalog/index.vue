<template>
  <div class="flex flex-col gap-10 w-full min-w-0">
    <section v-for="group in groups" :key="group.category" class="grid gap-6">
      <button
        class="lc-widget-group-head"
        type="button"
        @click="toggleCategory(group.category)"
      >
        <span class="flex-y-center gap-6">
          <span class="font-600">{{ group.category }}</span>
          <span class="text-11px text-muted">{{ group.items.length }}</span>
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
          class="lc-widget-card"
          :class="{
            'is-dragging': draggingType === item.definition.type,
          }"
          type="button"
          :title="item.definition.description || item.definition.title"
          @pointerdown="emits('pointerDrag', item.definition.type, $event)"
          @keydown.enter.prevent="emits('select', item.definition.type)"
          @keydown.space.prevent="emits('select', item.definition.type)"
        >
          <span class="lc-widget-card__icon">
            <Icon :name="item.definition.icon ?? 'i-lucide:box'" :size="15" />
          </span>
          <span class="lc-widget-card__title">
            {{ item.definition.title }}
          </span>
          <span
            v-if="item.bundle"
            class="lc-widget-card__dot"
            :class="`is-${item.state.value.status}`"
            :title="statusTip(item.state.value.status)"
          />
        </button>
      </div>
    </section>

    <a-empty
      v-if="!groups.length"
      :image="Empty.PRESENTED_IMAGE_SIMPLE"
      description="未找到匹配组件"
    />
  </div>
</template>

<script setup lang="ts">
import { Empty } from 'antdv-next'
import { shallowRef } from 'vue'
import { Icon } from '@/components/icon'

import type { MaterialStatus, RegisteredComponent } from '../../core'

export interface WidgetCatalogGroup {
  category: string
  items: RegisteredComponent[]
}

withDefaults(
  defineProps<{
    groups: WidgetCatalogGroup[]
    draggingType?: string | null
  }>(),
  {
    draggingType: null,
  }
)

const emits = defineEmits<{
  select: [type: string]
  pointerDrag: [type: string, event: PointerEvent]
}>()

const collapsed = shallowRef(new Set<string>())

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
.lc-widget-group-head {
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

.lc-widget-card {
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

  &.is-dragging {
    border-color: rgb(var(--w-color-primary) / 60%);
    border-style: dashed;
    opacity: 0.45;
  }
}

.lc-widget-card__icon {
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

.lc-widget-card__title {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
  color: rgb(var(--w-text-regular));
  white-space: nowrap;
}

.lc-widget-card__dot {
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
