<template>
  <a-drawer
    v-model:open="show"
    title="记事本"
    :size="drawerSize"
    placement="right"
    closable
    :classes="{ body: 'p-0! overflow-hidden!' }"
  >
    <div class="h-full min-h-0 overflow-hidden bg-page">
      <div
        class="h-full min-h-0 grid grid-cols-[280px_minmax(0,1fr)] max-md:grid-cols-1"
      >
        <aside class="min-h-0 flex flex-col b-r-1-muted bg-container">
          <div class="b-b-1-muted p-12">
            <div class="mb-10 flex items-center justify-between gap-8">
              <div class="min-w-0">
                <div class="text-sm text-main font-800">便签列表</div>
                <div class="mt-2 text-xs text-secondary">
                  {{ noteCountLabel }}
                </div>
              </div>
              <a-button type="primary" @click="addNote">
                <template #icon>
                  <Icon name="i-lucide:plus" :size="15" />
                </template>
                新建
              </a-button>
            </div>
            <a-input v-model:value="keyword" allow-clear placeholder="搜索笔记">
              <template #prefix>
                <Icon
                  name="i-lucide:search"
                  :size="14"
                  class="text-secondary"
                />
              </template>
            </a-input>
          </div>

          <div
            v-if="filteredNotes.length"
            ref="listViewport"
            class="min-h-0 flex-1 overflow-hidden"
          >
            <Scrollbar class="h-full" :classes="{ view: 'p-8' }">
              <Draggable
                :model-value="filteredNotes"
                item-key="id"
                :disabled="isDragDisabled"
                :modifiers="dragModifiers"
                class="flex flex-col gap-8"
                type="notebook-note"
                @update="handleNotesReorder"
              >
                <template #item="{ element: note, isDragging, isDropTarget }">
                  <button
                    type="button"
                    class="note-card w-full select-none rounded-8 border-1 border-solid p-10 text-left transition-colors"
                    :class="[
                      isDragDisabled
                        ? 'cursor-pointer'
                        : isDragging
                          ? 'cursor-grabbing'
                          : 'cursor-grab active:cursor-grabbing',
                      note.id === activeNote?.id
                        ? 'note-card-active border-primary bg-primary/10'
                        : 'border-regular bg-container hover:(border-primary bg-hover)',
                      {
                        'note-card-dragging': isDragging,
                        'note-card-drop-target': isDropTarget && !isDragging,
                      },
                    ]"
                    @click="selectNote(note.id)"
                  >
                    <div class="flex items-start gap-8">
                      <span
                        class="mt-1 size-28 shrink-0 flex items-center justify-center rounded-7"
                        :class="
                          note.pinned
                            ? 'bg-warning/10 text-warning'
                            : 'bg-secondary text-secondary'
                        "
                      >
                        <Icon
                          :name="
                            note.pinned
                              ? 'i-lucide:pin'
                              : 'i-lucide:notebook-tabs'
                          "
                          :size="15"
                        />
                      </span>
                      <div class="min-w-0 flex-1">
                        <div class="truncate text-sm text-main font-700">
                          {{ note.title || '未命名笔记' }}
                        </div>
                        <div class="mt-4 line-clamp-2 text-xs text-secondary">
                          {{ note.content || '空白笔记' }}
                        </div>
                        <div class="mt-6 text-11px text-placeholder">
                          {{ note.updatedAt }}
                        </div>
                      </div>
                    </div>
                  </button>
                </template>
              </Draggable>
            </Scrollbar>
          </div>

          <div
            v-else
            class="min-h-0 flex-1 flex items-center justify-center p-20"
          >
            <a-empty description="暂无匹配笔记" />
          </div>
        </aside>

        <section class="min-h-0 flex flex-col bg-page">
          <template v-if="activeNote">
            <header
              class="flex flex-wrap items-center justify-between gap-10 b-b-1-muted bg-container px-16 py-12"
            >
              <div class="min-w-0">
                <div class="text-sm text-main font-800">编辑笔记</div>
                <div class="mt-2 text-xs text-secondary">
                  更新于 {{ activeNote.updatedAt }}
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-8">
                <a-button @click="togglePin(activeNote)">
                  <template #icon>
                    <Icon
                      :name="
                        activeNote.pinned ? 'i-lucide:pin-off' : 'i-lucide:pin'
                      "
                      :size="15"
                    />
                  </template>
                  {{ activeNote.pinned ? '取消置顶' : '置顶' }}
                </a-button>
                <a-button @click="copyNote(activeNote)">
                  <template #icon>
                    <Icon name="i-lucide:copy" :size="15" />
                  </template>
                  复制
                </a-button>
                <a-popconfirm
                  title="确认删除这条笔记？"
                  ok-text="删除"
                  cancel-text="取消"
                  @confirm="deleteNote(activeNote)"
                >
                  <a-button danger>
                    <template #icon>
                      <Icon name="i-lucide:trash-2" :size="15" />
                    </template>
                    删除
                  </a-button>
                </a-popconfirm>
              </div>
            </header>

            <div class="min-h-0 flex-1 p-16">
              <div
                class="h-full min-h-0 flex flex-col rounded-8 b-1-secondary bg-container p-14"
              >
                <a-input
                  :value="activeNote.title"
                  class="note-title-input"
                  placeholder="笔记标题"
                  size="large"
                  @update:value="
                    updateNote(activeNote.id, { title: String($event) })
                  "
                />
                <a-textarea
                  :value="activeNote.content"
                  class="mt-12 flex-1"
                  placeholder="记录想法、待办或临时信息"
                  variant="borderless"
                  @update:value="
                    updateNote(activeNote.id, { content: String($event) })
                  "
                />
              </div>
            </div>
          </template>

          <div v-else class="h-full flex items-center justify-center p-20">
            <a-empty description="请选择或新建笔记" />
          </div>
        </section>
      </div>
    </div>
  </a-drawer>
</template>

<script setup lang="ts">
import { RestrictToElement } from '@dnd-kit/dom/modifiers'
import { useMediaQuery } from '@vueuse/core'
import { message } from 'antdv-next'
import { Icon } from '@/components'
import { Draggable } from '@/components/draggable'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'
import { useNotebook } from './hooks'
import type { DraggableModifiers } from '@/components/draggable'
import type { DragEndEvent } from '@dnd-kit/vue'
import type { NoteItem } from './types'

class RestrictToVerticalAxis extends RestrictToElement {
  override apply(operation: Parameters<RestrictToElement['apply']>[0]) {
    return { x: 0, y: operation.transform.y }
  }
}

const show = defineModel('show', { default: false })
const isNarrowScreen = useMediaQuery('(max-width: 768px)')
const drawerSize = computed(() => (isNarrowScreen.value ? '100%' : 920))
const listViewportRef = useTemplateRef<HTMLDivElement>('listViewport')
const dragModifiers: DraggableModifiers = [
  RestrictToElement.configure({ element: () => listViewportRef.value }),
  RestrictToVerticalAxis,
]
const {
  activeNote,
  filteredNotes,
  keyword,
  noteCountLabel,
  addNote,
  deleteNote,
  reorderNotes,
  selectNote,
  togglePin,
  updateNote,
} = useNotebook()
const isDragDisabled = computed(() => filteredNotes.value.length < 2)

function handleNotesReorder(_event: DragEndEvent, nextItems: NoteItem[]) {
  reorderNotes(nextItems.map((note) => note.id))
}

async function copyNote(note: NoteItem) {
  if (!navigator.clipboard) {
    message.warning('当前环境不支持复制')
    return
  }
  try {
    await navigator.clipboard.writeText(`${note.title}\n${note.content}`)
    message.success('已复制笔记内容')
  } catch {
    message.error('复制失败，请检查剪贴板权限')
  }
}
</script>

<style scoped lang="less">
/* 拖拽中的便签浮起并保持不透明底色，隐藏的占位克隆不参与阴影绘制 */
.note-card-dragging:not([data-dnd-placeholder]) {
  position: relative;
  z-index: 10;
  background-color: rgb(var(--w-bg-container));
  border-color: rgb(var(--w-color-primary));
  box-shadow: 0 8px 24px rgb(0 0 0 / 14%);

  &.note-card-active {
    background-image: linear-gradient(
      rgb(var(--w-color-primary) / 10%),
      rgb(var(--w-color-primary) / 10%)
    );
  }
}

.note-card-drop-target {
  background-color: rgb(var(--w-color-primary) / 6%);
  border-color: rgb(var(--w-color-primary) / 60%);
}

.note-title-input :deep(input) {
  font-weight: 800;
}

:deep(.ant-input-textarea),
:deep(.ant-input-textarea textarea) {
  height: 100%;
  min-height: 0;
  resize: none;
}
</style>
