<template>
  <AppSkeleton :loading="loading" class="h-full min-h-0">
    <div class="h-full min-h-0 min-w-0 flex flex-col gap-12">
      <div
        class="flex flex-wrap items-center justify-between gap-10 rounded-4 bg-container p-12"
      >
        <div class="min-w-0">
          <div class="flex items-center gap-8 text-main font-600">
            <Icon name="i-lucide:chart-no-axes-gantt" />
            甘特图
          </div>
          <div class="mt-3 text-xs text-secondary">
            共
            {{ ganttTasks.length }}
            个任务，拖拽任务条可调整排期，点击查看详情，右键查看更多操作
          </div>
        </div>

        <a-radio-group v-model:value="view" size="small">
          <a-radio-button
            v-for="item in viewOptions"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </a-radio-button>
        </a-radio-group>
      </div>

      <div class="min-h-320 min-w-0 flex-1 overflow-hidden">
        <Gantt
          v-model:selected="selectedTaskId"
          class="h-full min-h-0"
          :tasks="ganttTasks"
          :view="view"
          :task-height="28"
          :row-height="44"
          :context-menu-items="contextMenuItems"
          empty-text="暂无任务甘特图"
          @context-menu-select="handleContextMenuSelect"
          @task-dblclick="handleGanttDoubleClick"
          @task-update="handleGanttTaskUpdate"
        />
      </div>

      <List
        :items="sortedItems"
        :selected-task-id="selectedTaskId"
        @delete="emits('delete', $event)"
        @edit="emits('edit', $event)"
        @select="selectedTaskId = $event"
      />
    </div>
  </AppSkeleton>
</template>

<script lang="ts" setup>
import dayjs from 'dayjs'
import { message } from 'antdv-next'
import { AppSkeleton } from '@/components'
import { Gantt } from '@/components/gantt'
import type {
  GanttContextMenuItem,
  GanttContextMenuSelectEvent,
  GanttTask,
  GanttTaskUpdateEvent,
  GanttView,
} from '@/components/gantt'
import {
  getTaskAssigneeMeta,
  sortTasksByStatus,
  taskDateTimeFormat,
} from '../../constants'
import type { Task, TaskActionEmits } from '../types'
import List from './list.vue'
import {
  createTaskId,
  getTaskDateRange,
  shiftTaskDate,
  statusTaskColor,
  taskProgress,
} from './utils'

const emits = defineEmits<TaskActionEmits>()
const { loading = false } = defineProps<{ loading?: boolean }>()
const items = defineModel<Task[]>('items', { default: () => [] })

const view = shallowRef<GanttView>('month')
const selectedTaskId = shallowRef<number | null>(null)

const viewOptions: { label: string; value: GanttView }[] = [
  { label: '日', value: 'day' },
  { label: '周', value: 'week' },
  { label: '月', value: 'month' },
]

const contextMenuItems: GanttContextMenuItem[] = [
  { key: 'edit', label: '编辑任务' },
  { key: 'duplicate', label: '复制任务' },
  { key: 'markDone', label: '标记完成' },
  { key: 'divider-actions', divider: true },
  { key: 'delete', label: '删除任务', danger: true },
]

const sortedItems = computed(() => sortTasksByStatus(items.value))

const ganttTasks = computed<GanttTask[]>(() =>
  sortedItems.value.map((item) => {
    const range = getTaskDateRange(item)
    return {
      id: item.id,
      name: item.title,
      start: range.start,
      end: range.end,
      progress: taskProgress(item),
      color: statusTaskColor(item.status),
      assignee: getTaskAssigneeMeta(item.assignee).label,
      dependencies: [],
      meta: {
        description: item.description,
      },
    }
  })
)

watch(
  sortedItems,
  (nextItems) => {
    if (nextItems.length === 0) {
      selectedTaskId.value = null
      return
    }

    if (!nextItems.some((item) => item.id === selectedTaskId.value)) {
      selectedTaskId.value = nextItems[0].id
    }
  },
  { immediate: true }
)

function getTaskById(id: string | number) {
  const numericId = Number(id)
  if (!Number.isFinite(numericId)) return null
  return sortedItems.value.find((item) => item.id === numericId) ?? null
}

function updateTaskById(taskId: number, updater: (task: Task) => Task) {
  items.value = items.value.map((item) =>
    item.id === taskId ? updater(item) : item
  )
}

function handleGanttDoubleClick(task: GanttTask) {
  const current = getTaskById(task.id)
  if (current) emits('edit', current)
}

function handleGanttTaskUpdate(event: GanttTaskUpdateEvent) {
  const current = getTaskById(event.task.id)
  if (!current) return

  selectedTaskId.value = current.id
  updateTaskById(current.id, (item) => ({
    ...item,
    startDate: dayjs(event.start)
      .hour(9)
      .minute(0)
      .second(0)
      .format(taskDateTimeFormat),
    dueDate: dayjs(event.end)
      .hour(18)
      .minute(0)
      .second(0)
      .format(taskDateTimeFormat),
  }))
}

function duplicateTask(task: Task) {
  const duplicated: Task = {
    ...task,
    id: createTaskId(items.value),
    title: `${task.title} 副本`,
    dueDate: shiftTaskDate(task.dueDate, 1),
    createTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
  }

  if (task.startDate) {
    duplicated.startDate = shiftTaskDate(task.startDate, 1)
  }

  items.value = [duplicated, ...items.value]
  selectedTaskId.value = duplicated.id
  message.success('任务已复制')
}

function markTaskDone(task: Task) {
  updateTaskById(task.id, (item) => ({
    ...item,
    progress: 100,
    status: 2,
  }))
  message.success('任务已标记完成')
}

function handleContextMenuSelect(event: GanttContextMenuSelectEvent) {
  const task = getTaskById(event.task.id)
  if (!task) return

  selectedTaskId.value = task.id
  switch (event.item.key) {
    case 'edit':
      emits('edit', task)
      break
    case 'duplicate':
      duplicateTask(task)
      break
    case 'markDone':
      markTaskDone(task)
      break
    case 'delete':
      emits('delete', task)
      break
  }
}
</script>
