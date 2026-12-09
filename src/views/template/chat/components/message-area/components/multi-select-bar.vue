<template>
  <div
    class="flex flex-wrap items-center justify-between gap-12 bg-container px-16 py-12"
  >
    <div class="flex items-center gap-10">
      <span class="text-sm text-main font-500">
        已选择
        <span class="text-primary tabular-nums">{{ selectedCount }}</span>
        条消息
      </span>
      <button
        type="button"
        class="button h-26 rounded-5 px-8 text-xs text-secondary hover:(bg-hover text-primary)"
        @click="emits('toggleAll')"
      >
        {{ allSelected ? '取消全选' : `全选 (${totalSelectable})` }}
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-8">
      <a-button
        size="small"
        :disabled="selectedCount === 0"
        @click="emits('forward', 'single')"
      >
        <template #icon>
          <Icon name="i-lucide:forward" :size="14" />
        </template>
        逐条转发
      </a-button>

      <a-button
        size="small"
        type="primary"
        ghost
        :disabled="selectedCount === 0"
        @click="emits('forward', 'merged')"
      >
        <template #icon>
          <Icon name="i-lucide:layers" :size="14" />
        </template>
        合并转发
      </a-button>

      <a-button
        size="small"
        :disabled="selectedCount === 0"
        @click="emits('favorite')"
      >
        <template #icon>
          <Icon name="i-lucide:star" :size="14" />
        </template>
        收藏
      </a-button>

      <a-button
        size="small"
        danger
        :disabled="selectedCount === 0"
        @click="emits('delete')"
      >
        <template #icon>
          <Icon name="i-lucide:trash-2" :size="14" />
        </template>
        删除
      </a-button>

      <button
        type="button"
        class="button size-28 rounded-6 text-secondary hover:(bg-hover text-main)"
        title="退出多选 (Esc)"
        aria-label="退出多选模式"
        @click="emits('cancel')"
      >
        <Icon name="i-lucide:x" :size="16" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import type { ForwardMode } from '../../types'

const props = defineProps<{
  /**
   * @desc 已选消息数量
   */
  selectedCount: number
  /**
   * @desc 当前会话可选消息总数
   */
  totalSelectable: number
}>()

const emits = defineEmits<{
  toggleAll: []
  forward: [mode: ForwardMode]
  favorite: []
  delete: []
  cancel: []
}>()

const allSelected = computed(
  () =>
    props.totalSelectable > 0 && props.selectedCount >= props.totalSelectable
)
</script>
