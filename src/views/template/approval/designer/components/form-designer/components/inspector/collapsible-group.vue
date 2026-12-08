<template>
  <section>
    <button
      type="button"
      class="inspector-group-trigger group"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <Icon
        :name="icon"
        :size="16"
        class="shrink-0 text-muted transition-colors group-hover:text-main"
      />
      <span>{{ title }}</span>
      <slot name="extra" />
      <Icon
        name="i-lucide:chevron-down"
        :size="16"
        class="shrink-0 text-muted transition-[color,transform] duration-200 group-hover:text-main"
        :class="[$slots.extra ? '' : 'ml-auto', { '-rotate-90': !expanded }]"
      />
    </button>
    <div
      class="inspector-group-collapse"
      :class="{ 'is-expanded': expanded }"
      :aria-hidden="!expanded"
    >
      <div class="overflow-hidden">
        <div class="flex flex-col gap-12 px-2 pb-14 pt-6">
          <slot />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import { Icon } from '@/components/icon'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 分组标题
     */
    title: string
    /**
     * @desc 左侧图标名
     */
    icon: string
    /**
     * @desc 是否默认展开
     * @default true
     */
    defaultExpanded?: boolean
  }>(),
  { defaultExpanded: true }
)

const expanded = shallowRef(props.defaultExpanded)
</script>

<style scoped>
.inspector-group-trigger {
  display: flex;
  gap: 7px;
  align-items: center;
  width: 100%;
  padding: 9px 8px;
  font-size: 14px;
  font-weight: 600;
  color: rgb(var(--w-text-main));
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
  transition: background-color 0.15s ease;
}

.inspector-group-trigger:hover {
  background: rgb(var(--w-bg-hover) / 65%);
}

.inspector-group-collapse {
  display: grid;
  grid-template-rows: 0fr;
  padding: 0 8px;
  pointer-events: none;
  opacity: 0;
  transition:
    grid-template-rows 0.22s cubic-bezier(0.25, 0.8, 0.25, 1),
    opacity 0.18s ease;
}

.inspector-group-collapse.is-expanded {
  grid-template-rows: 1fr;
  pointer-events: auto;
  opacity: 1;
}
</style>
