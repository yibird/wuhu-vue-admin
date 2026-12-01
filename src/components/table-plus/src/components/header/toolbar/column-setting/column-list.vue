<template>
  <div>
    <div class="p-12">
      <a-input v-model:value="keyword" allow-clear placeholder="搜索列名">
        <template #prefix>
          <Icon name="i-lucide:search" :size="14" />
        </template>
      </a-input>
    </div>
    <Draggable
      v-if="filteredItems.length > 0"
      v-model="draft"
      item-key="key"
      tag="ul"
      class="max-h-300 overflow-y-auto mb-10"
      type="table-plus-column"
      handle-selector=".table-plus-column-drag-handle"
      @update="handleUpdate"
    >
      <template #item="{ element: item, index, isDragging, isDropTarget }">
        <li
          class="flex items-center gap-4 p-6 hover:bg-primary/6"
          :class="{
            'z-10 bg-container shadow-[0_4px_16px_rgb(0_0_0/0.16)]': isDragging,
            'bg-primary/6': isDropTarget,
          }"
        >
          <span
            class="table-plus-column-drag-handle size-24 flex shrink-0 cursor-grab items-center justify-center text-placeholder active:cursor-grabbing"
          >
            <Icon name="i-lucide:grip-vertical" :size="16" />
          </span>
          <a-checkbox
            :checked="item.visible"
            class="min-w-0 flex-1"
            @change="emit('toggle', item.key)"
          >
            {{ item.label }}
          </a-checkbox>
          <button
            type="button"
            :disabled="index === 0"
            aria-label="上移"
            class="move-button"
            @click="move(index, -1)"
          >
            <Icon name="i-lucide:chevron-up" :size="16" />
          </button>
          <button
            type="button"
            :disabled="index === draft.length - 1"
            aria-label="下移"
            class="move-button"
            @click="move(index, 1)"
          >
            <Icon name="i-lucide:chevron-down" :size="16" />
          </button>
        </li>
      </template>
    </Draggable>
    <div v-else class="h-200 flex-center">
      <a-empty />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { Draggable } from '@/components/draggable'
import { Icon } from '@/components/icon'
import type { TablePlusColumnSettingItem } from '@/components/table-plus/src/types'
import type { DragEndEvent } from '@dnd-kit/vue'

const props = defineProps<{
  /**
   * 全部列,顺序即当前展示顺序
   */
  items: TablePlusColumnSettingItem[]
}>()

const emit = defineEmits<{
  /**
   * 切换指定列的显示状态
   */
  toggle: [key: string]

  /**
   * 调整列顺序,携带合并后的完整列 key 顺序
   */
  reorder: [keys: string[]]
}>()

const keyword = ref('')
const draft = ref<TablePlusColumnSettingItem[]>([])

const filteredItems = computed(() => {
  const text = keyword.value.trim().toLowerCase()
  if (!text) return props.items

  return props.items.filter(
    (item) =>
      item.label.toLowerCase().includes(text) ||
      item.key.toLowerCase().includes(text)
  )
})

watch(
  filteredItems,
  (items) => {
    draft.value = items.map((item) => ({ ...item }))
  },
  { immediate: true }
)

/**
 * 把当前可见列的顺序合并回完整列顺序
 *
 * 搜索时拖拽只作用于可见子集,直接提交会丢失被隐藏列的位置,
 * 因此按可见 key 依次回填,其余列保持原位。
 *
 * @param keys 当前可见列的新顺序
 */
function emitReorder(keys: string[]) {
  const visible = new Set(keys)
  let cursor = 0

  emit(
    'reorder',
    props.items.map((item) =>
      visible.has(item.key) ? keys[cursor++] : item.key
    )
  )
}

function handleUpdate(
  _event: DragEndEvent,
  items: TablePlusColumnSettingItem[]
) {
  emitReorder(items.map((item) => item.key))
}

function move(index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= draft.value.length) return

  const next = [...draft.value]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  draft.value = next
  emitReorder(next.map((entry) => entry.key))
}
</script>

<style scoped lang="less">
.move-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  user-select: none;
  background: transparent;
  border: 0;
  border-radius: 4px;
  transition:
    color 0.2s,
    background-color 0.2s;

  &:hover:not(:disabled) {
    color: rgb(var(--w-text-main));
    background: rgb(var(--w-bg-hover));
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 24%);
  }

  &:disabled {
    color: rgb(var(--w-text-disabled));
    cursor: not-allowed;
  }
}
</style>
