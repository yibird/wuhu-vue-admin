<template>
  <Transition name="fade-pop">
    <div
      v-if="open && candidates.length > 0"
      class="absolute bottom-[calc(100%+8px)] left-0 z-20 w-260 max-w-full overflow-hidden rounded-10 b-1-muted bg-container shadow-lg"
      role="listbox"
      aria-label="选择要提及的群成员"
    >
      <div
        class="b-b-1-muted bg-secondary/60 px-10 py-6 text-11px text-secondary"
      >
        选择要提及的成员（↑↓ 切换，Enter 确认）
      </div>
      <div class="max-h-210 overflow-y-auto p-4">
        <button
          v-for="(item, index) in candidates"
          :key="item.id"
          type="button"
          role="option"
          :aria-selected="index === activeIndex"
          class="button w-full justify-start gap-8 rounded-6 px-8 py-6 text-left transition-colors"
          :class="
            index === activeIndex
              ? 'bg-primary/10 text-primary'
              : 'text-main hover:bg-hover'
          "
          @mouseenter="emits('update:activeIndex', index)"
          @mousedown.prevent="emits('select', item.name)"
        >
          <span
            v-if="item.isAll"
            class="size-26 shrink-0 flex-center rounded-full bg-primary/15 text-primary"
          >
            <Icon name="i-lucide:users" :size="14" />
          </span>
          <a-avatar v-else :src="item.avatar" :size="26" class="shrink-0">
            {{ item.name.slice(0, 1) }}
          </a-avatar>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-xs font-500">{{ item.name }}</span>
            <span
              v-if="item.meta"
              class="block truncate text-11px text-placeholder"
            >
              {{ item.meta }}
            </span>
          </span>
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'

export interface MentionCandidate {
  /**
   * @desc 成员唯一标识
   */
  id: string
  /**
   * @desc 提及显示的姓名
   */
  name: string
  /**
   * @desc 头像地址
   */
  avatar?: string
  /**
   * @desc 补充职位或说明
   */
  meta?: string
  /**
   * @desc 是否为「所有人」选项
   */
  isAll?: boolean
}

defineProps<{
  /**
   * @desc 是否显示提及弹窗
   */
  open: boolean
  /**
   * @desc 匹配的群成员候选项
   */
  candidates: MentionCandidate[]
  /**
   * @desc 当前高亮的候选下标
   */
  activeIndex: number
}>()

const emits = defineEmits<{
  'update:activeIndex': [index: number]
  select: [name: string]
}>()
</script>
