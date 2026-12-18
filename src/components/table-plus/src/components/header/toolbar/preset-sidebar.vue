<template>
  <aside class="min-h-0 flex flex-col b-r-1-muted bg-secondary/35">
    <slot name="top" />

    <div class="flex-none b-b-1-muted px-12 py-8 text-xs text-secondary">
      预设列表
    </div>

    <div class="flex-none px-8 pt-8 pb-4">
      <a-input v-model:value="keyword" allow-clear placeholder="搜索预设">
        <template #prefix>
          <Icon name="i-lucide:search" :size="14" />
        </template>
      </a-input>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto p-6">
      <div
        v-if="draftItems.length > 0 || isCreating"
        class="flex flex-col gap-4"
      >
        <div
          v-if="isCreating"
          class="preset-menu-item is-active"
          role="button"
          tabindex="0"
        >
          <span class="min-w-0 flex-1 truncate text-sm">
            {{ draftName?.trim() || '未命名预设' }}
          </span>
          <div class="preset-tags">
            <span class="preset-tag is-primary">新建</span>
          </div>
        </div>

        <Draggable
          v-if="draftItems.length > 0"
          v-model="draftItems"
          item-key="name"
          tag="ul"
          class="m-0 flex list-none flex-col gap-4 p-0"
          type="table-plus-preset-sidebar"
          handle-selector=".preset-drag-handle"
          @update="handleUpdate"
        >
          <template #item="{ element: item, isDragging, isDropTarget }">
            <li
              class="preset-menu-item"
              :class="{
                'is-active': !isCreating && selectedName === item.name,
                'is-deleting': confirmingName === item.name,
                'z-10 bg-container shadow-[0_4px_16px_rgb(0_0_0/0.16)]':
                  isDragging,
                'bg-primary/6': isDropTarget && !isDragging,
              }"
              role="button"
              tabindex="0"
              @click="emit('select', item.name)"
              @keydown.enter="emit('select', item.name)"
            >
              <span
                class="preset-drag-handle flex shrink-0 cursor-grab items-center justify-center text-placeholder active:cursor-grabbing"
                aria-label="拖拽排序"
                @click.stop
              >
                <Icon name="i-lucide:grip-vertical" :size="14" />
              </span>

              <span class="min-w-0 flex-1 truncate text-sm">
                {{ item.name }}
              </span>

              <div v-if="item.isDefault || item.isPublic" class="preset-tags">
                <span v-if="item.isDefault" class="preset-tag is-primary">
                  默认
                </span>
                <span v-if="item.isPublic" class="preset-tag is-success">
                  公开
                </span>
              </div>

              <a-popconfirm
                title="删除后不可恢复，确定删除该预设？"
                ok-text="删除"
                cancel-text="取消"
                :z-index="1300"
                @open-change="handlePopconfirmOpenChange(item.name, $event)"
                @confirm="handleConfirmDelete(item.name)"
              >
                <button
                  type="button"
                  title="删除预设"
                  aria-label="删除预设"
                  class="preset-delete-btn"
                  @click.stop
                >
                  <Icon name="i-lucide:trash-2" :size="14" />
                </button>
              </a-popconfirm>
            </li>
          </template>
        </Draggable>
      </div>

      <div
        v-else
        class="h-full flex flex-col items-center justify-center gap-6 px-12 text-center text-xs text-muted"
      >
        <Icon
          :name="items.length > 0 ? 'i-lucide:search-x' : 'i-lucide:bookmark'"
          :size="20"
          class="opacity-60"
        />
        <span>{{ items.length > 0 ? '未找到匹配预设' : '暂无预设' }}</span>
      </div>
    </div>
  </aside>
</template>

<script lang="ts" setup>
import { Draggable } from '@/components/draggable'
import { Icon } from '@/components/icon'
import type { DragEndEvent } from '@dnd-kit/vue'

export interface PresetSidebarItem {
  /**
   * @desc 预设名称
   */
  name: string

  /**
   * @desc 是否为默认预设
   */
  isDefault?: boolean

  /**
   * @desc 是否公开
   */
  isPublic?: boolean
}

const props = defineProps<{
  /**
   * @desc 已保存的预设列表
   */
  items: PresetSidebarItem[]

  /**
   * @desc 当前选中的预设名称
   */
  selectedName?: string

  /**
   * @desc 是否处于新建预设态
   */
  isCreating: boolean

  /**
   * @desc 新建态下实时输入的预设名称
   */
  draftName?: string
}>()

const emit = defineEmits<{
  /**
   * @desc 选中指定预设
   */
  select: [name: string]

  /**
   * @desc 确认删除指定预设
   */
  delete: [name: string]

  /**
   * @desc 拖拽排序完成，携带合并后的完整预设名称顺序
   */
  reorder: [names: string[]]
}>()

const keyword = shallowRef('')
const confirmingName = shallowRef<string>()
const draftItems = ref<PresetSidebarItem[]>([])

const filteredItems = computed(() => {
  const text = keyword.value.trim().toLowerCase()
  if (!text) return props.items

  return props.items.filter((item) => item.name.toLowerCase().includes(text))
})

watch(
  filteredItems,
  (items) => {
    draftItems.value = items.map((item) => ({ ...item }))
  },
  { immediate: true }
)

function handleUpdate(_event: DragEndEvent, nextVisible: PresetSidebarItem[]) {
  const visibleNames = nextVisible.map((item) => item.name)
  const visibleSet = new Set(visibleNames)
  let cursor = 0

  emit(
    'reorder',
    props.items.map((item) =>
      visibleSet.has(item.name) ? visibleNames[cursor++] : item.name
    )
  )
}

function handlePopconfirmOpenChange(name: string, open: boolean) {
  if (open) {
    confirmingName.value = name
  } else if (confirmingName.value === name) {
    confirmingName.value = undefined
  }
}

function handleConfirmDelete(name: string) {
  confirmingName.value = undefined
  emit('delete', name)
}
</script>

<style scoped lang="less">
.preset-menu-item {
  display: flex;
  gap: 6px;
  align-items: center;
  min-height: 36px;
  padding: 6px 8px;
  color: rgb(var(--w-text-regular));
  cursor: pointer;
  user-select: none;
  border-radius: 6px;
  transition:
    color 0.15s,
    background-color 0.15s;

  &:hover {
    color: rgb(var(--w-text-main));
    background-color: rgb(var(--w-bg-hover));
  }

  &.is-active {
    font-weight: 500;
    color: rgb(var(--w-color-primary));
    background-color: rgb(var(--w-color-primary) / 10%);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 24%);
  }
}

.preset-tags {
  display: inline-flex;
  flex-shrink: 0;
  gap: 4px;
  align-items: center;
}

.preset-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 20px;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  border-radius: 4px;

  &.is-primary {
    color: rgb(var(--w-color-primary));
    background-color: rgb(var(--w-color-primary) / 12%);
  }

  &.is-success {
    color: rgb(var(--w-color-success));
    background-color: rgb(var(--w-color-success) / 12%);
  }
}

.preset-delete-btn {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 0;
  height: 24px;
  padding: 0;
  margin-left: -6px;
  overflow: hidden;
  color: rgb(var(--w-text-secondary));
  pointer-events: none;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 4px;
  opacity: 0;
  transition:
    width 0.15s,
    margin-left 0.15s,
    opacity 0.15s,
    color 0.15s,
    background-color 0.15s;

  .preset-menu-item:hover &,
  .preset-menu-item.is-deleting &,
  &:focus-visible {
    width: 24px;
    margin-left: 0;
    pointer-events: auto;
    opacity: 1;
  }

  &:hover {
    color: rgb(var(--w-color-error));
    background-color: rgb(var(--w-color-error) / 10%);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px rgb(var(--w-color-error) / 24%);
  }
}
</style>
