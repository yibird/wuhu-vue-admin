<template>
  <section ref="rootRef" class="inspector-group-card">
    <button
      type="button"
      class="inspector-group-trigger group"
      :class="{ 'is-expanded': expanded }"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <span class="inspector-group-icon">
        <Icon :name="icon" :size="13" />
      </span>
      <span class="truncate">{{ title }}</span>
      <slot name="extra" />
      <Icon
        name="i-lucide:chevron-down"
        :size="15"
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
        <div class="flex flex-col gap-12 p-12">
          <slot />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'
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

const rootRef = useTemplateRef<HTMLElement>('rootRef')
const expanded = shallowRef(props.defaultExpanded)

function expandAndScroll() {
  expanded.value = true
  rootRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}

defineExpose({
  expand: () => {
    expanded.value = true
  },
  expandAndScroll,
})
</script>

<style scoped>
.inspector-group-card {
  overflow: hidden;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 8px;
  box-shadow: 0 1px 2px rgb(0 0 0 / 3%);
}

.inspector-group-trigger {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  padding: 9px 10px;
  font-size: 13px;
  font-weight: 600;
  color: rgb(var(--w-text-main));
  text-align: left;
  cursor: pointer;
  background: rgb(var(--w-bg-secondary) / 60%);
  border: 0;
  border-bottom: 1px solid transparent;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.inspector-group-trigger.is-expanded {
  border-bottom-color: rgb(var(--w-border-muted));
}

.inspector-group-trigger:hover {
  background: rgb(var(--w-bg-hover) / 80%);
}

.inspector-group-icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  color: rgb(var(--w-color-primary));
  background: rgb(var(--w-color-primary) / 10%);
  border-radius: 5px;
}

.inspector-group-collapse {
  display: grid;
  grid-template-rows: 0fr;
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
