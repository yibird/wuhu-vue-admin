<template>
  <div
    class="grid grid-cols-2 gap-12"
    :class="fillHeight ? 'min-h-0 flex-1' : 'h-380'"
  >
    <div class="min-h-0 flex flex-col gap-8 rounded-6 b-1-muted p-12">
      <div class="min-h-22 flex items-center justify-between text-secondary">
        <span>全部列({{ leftColumns.length }})</span>
        <a-checkbox
          :checked="isAllLeftSelected"
          :indeterminate="isLeftIndeterminate"
          :disabled="leftColumns.length === 0"
          @change="toggleSelectAll"
        >
          <span class="text-xs text-secondary">全选</span>
        </a-checkbox>
      </div>
      <a-input v-model:value="keyword" allow-clear placeholder="搜索列名">
        <template #prefix>
          <Icon name="i-lucide:search" :size="14" />
        </template>
      </a-input>
      <div v-if="leftColumns.length > 0" class="min-h-0 flex-1 overflow-y-auto">
        <div
          v-for="column in leftColumns"
          :key="column.key"
          class="rounded-4 px-8 py-6 hover:bg-hover"
        >
          <a-checkbox
            :checked="selectedSet.has(column.key)"
            @change="toggleColumn(column.key)"
          >
            <span class="text-sm text-main">{{ column.label }}</span>
          </a-checkbox>
        </div>
      </div>
      <div v-else class="flex-1 flex-center">
        <a-empty />
      </div>
    </div>

    <div class="min-h-0 flex flex-col gap-8 rounded-6 b-1-muted p-12">
      <div class="min-h-22 flex items-center justify-between text-secondary">
        <span>已选列({{ selectedColumns.length }})</span>
        <a-button
          type="link"
          size="small"
          class="h-auto px-0 text-xs"
          :disabled="rightColumns.length === 0"
          @click="clearSelected"
        >
          清空
        </a-button>
      </div>
      <a-input v-model:value="rightKeyword" allow-clear placeholder="搜索列名">
        <template #prefix>
          <Icon name="i-lucide:search" :size="14" />
        </template>
      </a-input>
      <div
        v-if="rightColumns.length > 0"
        class="min-h-0 flex-1 overflow-y-auto"
      >
        <Draggable
          v-model="rightColumns"
          item-key="key"
          class="flex flex-col gap-6"
          type="table-plus-column-picker"
          handle-selector=".table-plus-column-picker-drag-handle"
          @update="handleRightUpdate"
        >
          <template #item="{ element: column, isDragging, isDropTarget }">
            <div
              class="group flex items-center gap-6 rounded-6 b-1-muted bg-container px-8 py-6 transition-colors duration-150"
              :class="
                isDragging
                  ? 'z-10 shadow-[0_4px_16px_rgb(0_0_0/0.16)]'
                  : isDropTarget
                    ? 'bg-primary/6'
                    : 'hover:bg-hover/50'
              "
            >
              <span
                class="table-plus-column-picker-drag-handle shrink-0 cursor-grab text-placeholder active:cursor-grabbing"
              >
                <Icon name="i-lucide:grip-vertical" :size="18" />
              </span>
              <span class="min-w-0 flex-1 truncate text-sm text-main">
                {{ column.label }}
              </span>
              <button
                type="button"
                class="size-24 flex shrink-0 cursor-pointer items-center justify-center rounded-4 border-0 bg-transparent p-0 text-placeholder opacity-0 outline-none transition-[opacity,color,background-color] duration-150 group-hover:opacity-100 hover:(bg-error/10 text-error) focus-visible:(opacity-100 ring-2 ring-primary/24)"
                aria-label="移除"
                @click="removeColumn(column.key)"
              >
                <Icon name="i-lucide:x" :size="14" />
              </button>
            </div>
          </template>
        </Draggable>
      </div>
      <div v-else class="flex-1 flex-center">
        <a-empty />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { Draggable } from '@/components/draggable'
import { Icon } from '@/components/icon'
import type { TablePlusColumnMeta } from '@/components/table-plus/src/types'
import type { DragEndEvent } from '@dnd-kit/vue'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 可选的列,左侧「全部列」的数据源
     */
    columns: TablePlusColumnMeta[]

    /**
     * @desc 是否占满父容器剩余高度（关闭时固定 380px 高度）
     * @default false
     */
    fillHeight?: boolean
  }>(),
  { fillHeight: false }
)

/**
 * 已选列的 key,顺序即右侧列表的展示顺序
 */
const selected = defineModel<string[]>({ required: true })

const keyword = ref('')
const rightKeyword = ref('')

const selectedSet = computed(() => new Set(selected.value))

const leftColumns = computed(() => {
  const text = keyword.value.trim().toLowerCase()
  if (!text) return props.columns

  return props.columns.filter(
    (column) =>
      column.label.toLowerCase().includes(text) ||
      column.key.toLowerCase().includes(text)
  )
})

const leftSelectedCount = computed(
  () =>
    leftColumns.value.filter((column) => selectedSet.value.has(column.key))
      .length
)

const isAllLeftSelected = computed(
  () =>
    leftColumns.value.length > 0 &&
    leftSelectedCount.value === leftColumns.value.length
)

const isLeftIndeterminate = computed(
  () =>
    leftSelectedCount.value > 0 &&
    leftSelectedCount.value < leftColumns.value.length
)

const selectedColumns = computed(() => {
  const map = new Map(props.columns.map((column) => [column.key, column]))

  return selected.value
    .map((key) => map.get(key))
    .filter((column): column is TablePlusColumnMeta => Boolean(column))
})

const filteredSelectedColumns = computed(() => {
  const text = rightKeyword.value.trim().toLowerCase()
  if (!text) return selectedColumns.value

  return selectedColumns.value.filter(
    (column) =>
      column.label.toLowerCase().includes(text) ||
      column.key.toLowerCase().includes(text)
  )
})

const rightColumns = ref<TablePlusColumnMeta[]>([])

watch(
  filteredSelectedColumns,
  (columns) => {
    rightColumns.value = columns.map((column) => ({ ...column }))
  },
  { immediate: true }
)

function toggleColumn(key: string) {
  selected.value = selectedSet.value.has(key)
    ? selected.value.filter((item) => item !== key)
    : [...selected.value, key]
}

function toggleSelectAll() {
  if (leftColumns.value.length === 0) return

  if (isAllLeftSelected.value) {
    const removeSet = new Set(leftColumns.value.map((column) => column.key))
    selected.value = selected.value.filter((key) => !removeSet.has(key))
    return
  }

  const missing = leftColumns.value
    .map((column) => column.key)
    .filter((key) => !selectedSet.value.has(key))
  selected.value = [...selected.value, ...missing]
}

function clearSelected() {
  if (rightColumns.value.length === 0) return

  if (!rightKeyword.value.trim()) {
    selected.value = []
    return
  }

  const removeSet = new Set(rightColumns.value.map((column) => column.key))
  selected.value = selected.value.filter((key) => !removeSet.has(key))
}

function removeColumn(key: string) {
  selected.value = selected.value.filter((item) => item !== key)
}

/**
 * 把右侧可见列的新顺序合并回完整已选顺序
 *
 * @param _event 拖拽结束事件
 * @param items 当前可见列的新顺序
 */
function handleRightUpdate(_event: DragEndEvent, items: TablePlusColumnMeta[]) {
  const visibleKeys = items.map((column) => column.key)
  const visibleSet = new Set(visibleKeys)
  let cursor = 0
  selected.value = selected.value.map((key) =>
    visibleSet.has(key) ? visibleKeys[cursor++] : key
  )
}
</script>
