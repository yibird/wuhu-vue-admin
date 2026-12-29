<template>
  <header
    class="box-border w-full flex items-center gap-8 px-12 pb-8 pt-12 transition-[padding] duration-200 ease-[var(--w-motion-ease-enter)]"
    :class="
      collapsed
        ? 'justify-center px-8 pb-8 max-xl:(justify-end px-12 py-8)'
        : 'justify-between max-xl:py-8'
    "
  >
    <a-button
      v-if="!collapsed"
      type="primary"
      class="min-w-0 flex-1"
      title="新建对话"
      @click="emits('create')"
    >
      <template #icon>
        <Icon name="i-lucide:square-pen" :size="15" />
      </template>
      新对话
    </a-button>

    <button
      type="button"
      class="size-34 shrink-0 inline-flex items-center justify-center gap-5 rounded-6 border-0 bg-transparent text-12px text-secondary cursor-pointer transition-colors duration-150 hover:(bg-hover text-main) focus-visible:(bg-hover text-main ring-2 ring-primary/20 outline-none) active:scale-94"
      :class="{ 'w-auto px-10': collapsed && isCompactViewport }"
      :title="collapsed ? '展开侧栏' : '收起侧栏'"
      :aria-label="collapsed ? '展开侧栏' : '收起侧栏'"
      @click="collapsed = !collapsed"
    >
      <Icon
        v-if="isCompactViewport"
        :name="collapsed ? 'i-lucide:chevron-down' : 'i-lucide:chevron-up'"
        :size="16"
      />
      <Icon
        v-else
        :name="
          collapsed ? 'i-lucide:panel-left-open' : 'i-lucide:panel-left-close'
        "
        :size="18"
      />
      <span v-if="collapsed && isCompactViewport" class="font-500">
        展开会话
      </span>
    </button>
  </header>
</template>

<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'

const collapsed = defineModel<boolean>('collapsed', { default: false })
const isCompactViewport = useMediaQuery('(max-width: 1279px)')

const emits = defineEmits<{
  create: []
}>()
</script>
