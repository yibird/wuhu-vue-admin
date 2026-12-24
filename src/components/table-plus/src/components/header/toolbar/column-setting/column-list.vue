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
      <template #item="{ element: item, isDragging, isDropTarget }">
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
          <a-tooltip
            :title="item.fixed === 'left' ? '取消左固定' : '固定到左侧'"
          >
            <button
              type="button"
              :aria-label="item.fixed === 'left' ? '取消左固定' : '固定到左侧'"
              :aria-pressed="item.fixed === 'left'"
              class="pin-button"
              :class="{ 'is-active': item.fixed === 'left' }"
              @click="emit('toggleFixed', item.key, 'left')"
            >
              <Icon name="i-lucide:arrow-left-to-line" :size="15" />
            </button>
          </a-tooltip>
          <a-tooltip
            :title="item.fixed === 'right' ? '取消右固定' : '固定到右侧'"
          >
            <button
              type="button"
              :aria-label="item.fixed === 'right' ? '取消右固定' : '固定到右侧'"
              :aria-pressed="item.fixed === 'right'"
              class="pin-button"
              :class="{ 'is-active': item.fixed === 'right' }"
              @click="emit('toggleFixed', item.key, 'right')"
            >
              <Icon name="i-lucide:arrow-right-to-line" :size="15" />
            </button>
          </a-tooltip>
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
import type {
  TablePlusColumnFixed,
  TablePlusColumnSettingItem,
} from '@/components/table-plus/src/types'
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
   * 切换指定列的固定位置
   */
  toggleFixed: [key: string, side: TablePlusColumnFixed]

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
</script>

<style scoped lang="less">
.pin-button {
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

  &:hover {
    color: rgb(var(--w-text-main));
    background: rgb(var(--w-bg-hover));
  }

  &.is-active {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 12%);

    &:hover {
      color: rgb(var(--w-color-primary));
      background: rgb(var(--w-color-primary) / 18%);
    }
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 24%);
  }
}
</style>
