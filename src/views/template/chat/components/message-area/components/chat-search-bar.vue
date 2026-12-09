<template>
  <div
    class="flex flex-wrap items-center justify-between gap-10 b-b-1-muted bg-secondary/55 px-15 py-8"
  >
    <div class="flex min-w-0 flex-1 items-center gap-8">
      <div class="relative min-w-180 max-w-300 flex-1">
        <a-input
          ref="inputRef"
          v-model:value="keyword"
          size="small"
          allow-clear
          placeholder="搜索当前会话消息…"
          aria-label="搜索当前会话消息"
          @keydown.enter.exact.prevent="emits('next')"
          @keydown.shift.enter.prevent="emits('prev')"
          @keydown.esc.prevent="emits('close')"
        >
          <template #prefix>
            <Icon name="i-lucide:search" :size="14" class="text-secondary" />
          </template>
        </a-input>
      </div>

      <div
        v-if="keyword.trim()"
        class="flex shrink-0 items-center gap-4 text-xs text-secondary tabular-nums"
      >
        <span>
          {{
            matchCount > 0
              ? `${activeMatchIndex + 1} / ${matchCount}`
              : '无匹配'
          }}
        </span>
        <button
          type="button"
          class="button size-24 rounded-5 text-secondary transition-colors hover:(bg-hover text-primary) disabled:(cursor-not-allowed opacity-40)"
          :disabled="matchCount === 0"
          title="上一条匹配 (Shift+Enter)"
          aria-label="上一条匹配消息"
          @click="emits('prev')"
        >
          <Icon name="i-lucide:chevron-up" :size="14" />
        </button>
        <button
          type="button"
          class="button size-24 rounded-5 text-secondary transition-colors hover:(bg-hover text-primary) disabled:(cursor-not-allowed opacity-40)"
          :disabled="matchCount === 0"
          title="下一条匹配 (Enter)"
          aria-label="下一条匹配消息"
          @click="emits('next')"
        >
          <Icon name="i-lucide:chevron-down" :size="14" />
        </button>
      </div>
    </div>

    <div class="flex items-center gap-6">
      <div class="flex items-center gap-4 rounded-6 bg-container p-2 b-1-muted">
        <button
          v-for="tab in filterOptions"
          :key="tab.value"
          type="button"
          class="button h-24 rounded-5 px-8 text-xs transition-colors"
          :class="
            filterType === tab.value
              ? 'bg-primary text-white font-500'
              : 'text-secondary hover:(bg-hover text-main)'
          "
          @click="filterType = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <button
        type="button"
        class="button size-26 rounded-6 text-secondary transition-colors hover:(bg-hover text-main)"
        title="关闭搜索 (Esc)"
        aria-label="关闭会话内搜索"
        @click="emits('close')"
      >
        <Icon name="i-lucide:x" :size="15" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'

export type ChatMessageFilterType = 'all' | 'image' | 'file' | 'favorite'

defineProps<{
  /**
   * @desc 匹配消息总数
   */
  matchCount: number
  /**
   * @desc 当前激活的匹配索引（从 0 开始）
   */
  activeMatchIndex: number
}>()

const emits = defineEmits<{
  prev: []
  next: []
  close: []
}>()

const keyword = defineModel<string>('keyword', { default: '' })
const filterType = defineModel<ChatMessageFilterType>('filterType', {
  default: 'all',
})

const inputRef = ref<{ focus: () => void }>()

const filterOptions: Array<{ value: ChatMessageFilterType; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'image', label: '图片' },
  { value: 'file', label: '文件' },
  { value: 'favorite', label: '收藏' },
]

function focusInput() {
  nextTick(() => inputRef.value?.focus())
}

onMounted(focusInput)

defineExpose({
  focus: focusInput,
})
</script>
