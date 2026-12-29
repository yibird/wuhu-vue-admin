<template>
  <div
    class="queue-panel mb-8 overflow-hidden rounded-14 bg-[rgb(var(--w-bg-secondary)/72%)] backdrop-blur-md"
  >
    <div
      class="flex items-center justify-between gap-8 px-12 py-8"
      :class="{ 'border-0 b-b-1-muted': !collapsed }"
    >
      <button
        type="button"
        class="min-w-0 flex items-center gap-7 border-0 bg-transparent p-0 text-left cursor-pointer"
        :aria-expanded="!collapsed"
        @click="collapsed = !collapsed"
      >
        <span
          class="size-22 shrink-0 inline-flex items-center justify-center rounded-6 bg-primary/12 text-primary"
        >
          <Icon name="i-lucide:list-ordered" :size="13" />
        </span>
        <span class="text-12px text-main font-600">待发送队列</span>
        <span
          class="rounded-full bg-primary/12 px-7 py-1 text-10.5px text-primary font-600 tabular-nums"
        >
          {{ items.length }}
        </span>
        <span class="truncate text-11px text-muted max-sm:hidden">
          {{
            isRunning
              ? '当前回复完成后按序自动发送，支持拖拽调整顺序'
              : '可拖拽排序、编辑或点击立即执行'
          }}
        </span>
        <Icon
          name="i-lucide:chevron-down"
          :size="13"
          class="shrink-0 text-muted transition-transform duration-150"
          :class="{ '-rotate-90': collapsed }"
        />
      </button>

      <div class="shrink-0 flex items-center gap-6">
        <button
          v-if="!isRunning"
          type="button"
          class="h-24 inline-flex items-center gap-4 rounded-7 border-0 bg-primary px-9 text-11px text-white font-500 cursor-pointer transition-opacity hover:opacity-90"
          @click="emits('run-all')"
        >
          <Icon name="i-lucide:play" :size="11" />
          开始执行
        </button>
        <button
          type="button"
          class="h-24 inline-flex items-center gap-4 rounded-7 border-0 bg-transparent px-7 text-11px text-secondary cursor-pointer transition-colors hover:(bg-hover text-error)"
          @click="emits('clear')"
        >
          清空
        </button>
      </div>
    </div>

    <div
      v-if="!collapsed"
      class="max-h-188 overflow-x-hidden overflow-y-auto p-6"
    >
      <Draggable
        :model-value="items"
        item-key="id"
        handle-selector=".queue-drag-handle"
        :animation="160"
        :disabled="Boolean(editingId)"
        class="flex flex-col gap-5"
        type="agent-send-queue"
        @update:model-value="emits('reorder', $event)"
      >
        <template #item="{ element: task, index, isDragging, isDropTarget }">
          <div
            class="queue-item group flex items-center gap-8 rounded-10 bg-container px-9 py-7 transition-[border-color,box-shadow,background-color,transform] duration-150"
            :class="{
              'is-dragging z-20 scale-[1.01] shadow-md': isDragging,
              'is-drop-target bg-primary/6': isDropTarget,
              'is-editing': editingId === task.id,
            }"
          >
            <span
              class="queue-drag-handle size-22 shrink-0 inline-flex items-center justify-center rounded-5 text-muted transition-colors hover:(bg-hover text-main)"
              :class="
                editingId
                  ? 'cursor-not-allowed opacity-40'
                  : 'cursor-grab active:cursor-grabbing'
              "
              title="拖拽调整发送顺序"
            >
              <Icon name="i-lucide:grip-vertical" :size="14" />
            </span>

            <span
              class="size-20 shrink-0 inline-flex items-center justify-center rounded-full text-10.5px font-600 tabular-nums"
              :class="
                index === 0
                  ? 'bg-primary/14 text-primary'
                  : 'bg-muted text-secondary'
              "
            >
              {{ index + 1 }}
            </span>

            <!-- 内联编辑态 -->
            <template v-if="editingId === task.id">
              <a-input
                :ref="bindEditInput"
                v-model:value="editingPrompt"
                size="small"
                class="min-w-0 flex-1"
                placeholder="请输入排队任务内容"
                aria-label="编辑排队任务"
                @press-enter="saveEdit"
                @keydown.esc.prevent="cancelEdit"
              />
              <div class="shrink-0 flex items-center gap-4">
                <button
                  type="button"
                  class="size-24 inline-flex items-center justify-center rounded-6 border-0 bg-primary text-white cursor-pointer transition-opacity hover:opacity-90 disabled:(cursor-not-allowed opacity-40)"
                  :disabled="!editingPrompt.trim()"
                  title="保存"
                  aria-label="保存修改"
                  @click="saveEdit"
                >
                  <Icon name="i-lucide:check" :size="13" />
                </button>
                <button
                  type="button"
                  class="size-24 inline-flex items-center justify-center rounded-6 border-0 bg-muted text-secondary cursor-pointer transition-colors hover:(bg-hover text-main)"
                  title="取消"
                  aria-label="取消编辑"
                  @click="cancelEdit"
                >
                  <Icon name="i-lucide:x" :size="13" />
                </button>
              </div>
            </template>

            <!-- 展示态 -->
            <template v-else>
              <div class="min-w-0 flex-1 flex items-center gap-6">
                <span
                  class="min-w-0 flex-1 truncate text-12.5px text-main leading-19px"
                  :title="task.prompt"
                >
                  {{ task.prompt }}
                </span>
                <span
                  v-if="task.attachments?.length"
                  class="shrink-0 inline-flex items-center gap-3 rounded-5 bg-muted px-6 py-1 text-10.5px text-secondary tabular-nums"
                  :title="`包含 ${task.attachments.length} 个附件`"
                >
                  <Icon name="i-lucide:paperclip" :size="10" />
                  {{ task.attachments.length }}
                </span>
              </div>

              <div class="shrink-0 flex items-center gap-3">
                <button
                  v-if="!isRunning"
                  type="button"
                  class="size-24 inline-flex items-center justify-center rounded-6 border-0 bg-transparent text-secondary cursor-pointer transition-colors hover:(bg-primary/10 text-primary)"
                  title="立即发送"
                  aria-label="立即发送"
                  @click="emits('run-item', task.id)"
                >
                  <Icon name="i-lucide:send-horizontal" :size="13" />
                </button>
                <button
                  type="button"
                  class="size-24 inline-flex items-center justify-center rounded-6 border-0 bg-transparent text-secondary cursor-pointer transition-colors hover:(bg-hover text-main)"
                  title="编辑任务"
                  aria-label="编辑任务"
                  @click="startEdit(task)"
                >
                  <Icon name="i-lucide:pencil" :size="13" />
                </button>
                <button
                  type="button"
                  class="size-24 inline-flex items-center justify-center rounded-6 border-0 bg-transparent text-secondary cursor-pointer transition-colors hover:(bg-error/10 text-error)"
                  title="删除任务"
                  aria-label="删除任务"
                  @click="handleDelete(task.id)"
                >
                  <Icon name="i-lucide:trash-2" :size="13" />
                </button>
              </div>
            </template>
          </div>
        </template>
      </Draggable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Draggable } from '@/components/draggable'
import { isObject } from '@/utils/is'
import type { AgentQueuedTask } from '../types'

const props = withDefaults(
  defineProps<{
    items: AgentQueuedTask[]
    isRunning?: boolean
  }>(),
  {
    isRunning: false,
  }
)

const emits = defineEmits<{
  clear: []
  delete: [id: string]
  edit: [id: string, prompt: string]
  reorder: [items: AgentQueuedTask[]]
  'run-all': []
  'run-item': [id: string]
}>()

const collapsed = shallowRef(false)
const editingId = shallowRef('')
const editingPrompt = shallowRef('')
let editInputRef: { focus?: () => void; select?: () => void } | null = null

function bindEditInput(el: unknown) {
  editInputRef = isObject(el)
    ? (el as { focus?: () => void; select?: () => void })
    : null
}

watch(
  () => props.items,
  (next) => {
    if (editingId.value && !next.some((item) => item.id === editingId.value)) {
      cancelEdit()
    }
  }
)

function startEdit(task: AgentQueuedTask) {
  editingId.value = task.id
  editingPrompt.value = task.prompt
  nextTick(() => {
    editInputRef?.focus?.()
    editInputRef?.select?.()
  })
}

function cancelEdit() {
  editingId.value = ''
  editingPrompt.value = ''
}

function saveEdit() {
  const nextPrompt = editingPrompt.value.trim()
  if (!editingId.value || !nextPrompt) return
  emits('edit', editingId.value, nextPrompt)
  cancelEdit()
}

function handleDelete(id: string) {
  if (editingId.value === id) cancelEdit()
  emits('delete', id)
}
</script>

<style scoped>
.queue-panel {
  border: 1px solid rgb(var(--w-border-muted) / 92%);
}

.queue-item {
  border: 1px solid rgb(var(--w-border-muted) / 80%);
}

.queue-item.is-dragging {
  border-color: rgb(var(--w-color-primary) / 50%);
}

.queue-item.is-drop-target {
  border-color: rgb(var(--w-color-primary) / 40%);
}

.queue-item.is-editing {
  border-color: rgb(var(--w-color-primary) / 45%);
}
</style>
