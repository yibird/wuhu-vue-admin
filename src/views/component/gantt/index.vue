<template>
  <View :full="true" :padding="false" class="bg-page">
    <div
      class="h-full min-h-full w-full overflow-x-hidden overflow-y-auto p-16 md:p-20"
    >
      <section
        class="mx-auto max-w-1280 rounded-8 b-1-muted bg-container p-16 shadow-xs md:p-20"
      >
        <header
          class="mb-16 flex flex-wrap items-start justify-between gap-12 b-b-1-muted pb-14"
        >
          <div class="min-w-0">
            <h1 class="m-0 text-xl text-main font-600">Gantt</h1>
            <p class="mb-0 mt-6 text-sm leading-22 text-secondary">
              基于
              @wuhu-vue-ui/gantt，支持任务排期拖拽、依赖连线、详情浮层与上下文菜单。
            </p>
          </div>
          <a-tag color="blue">src/components/gantt</a-tag>
        </header>

        <div class="grid gap-12">
          <div class="flex flex-wrap items-center justify-between gap-10">
            <a-segmented v-model:value="view" :options="viewOptions" />
            <span class="text-xs text-muted">
              拖拽任务条调整排期，点击查看详情，右键查看更多操作
            </span>
          </div>
          <div class="h-500 min-w-0">
            <Gantt
              :tasks="tasks"
              :view="view"
              :context-menu-items="contextMenuItems"
              @task-update="handleTaskUpdate"
              @context-menu-select="handleContextMenuSelect"
            />
          </div>
        </div>
      </section>
    </div>
  </View>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { message } from 'antdv-next'
import { Gantt } from '@/components/gantt'
import type {
  GanttContextMenuItem,
  GanttContextMenuSelectEvent,
  GanttTask,
  GanttTaskUpdateEvent,
  GanttView,
} from '@/components/gantt'

const view = shallowRef<GanttView>('week')
const viewOptions: { label: string; value: GanttView }[] = [
  { label: '日', value: 'day' },
  { label: '周', value: 'week' },
  { label: '月', value: 'month' },
]

const contextMenuItems: GanttContextMenuItem[] = [
  { key: 'detail', label: '查看详情' },
  { key: 'markDone', label: '标记完成' },
]

const tasks = shallowRef<GanttTask[]>([
  {
    id: 'discovery',
    name: '需求梳理',
    start: '2026-08-03',
    end: '2026-08-07',
    progress: 100,
    color: '#52c41a',
  },
  {
    id: 'architecture',
    name: '架构设计',
    start: '2026-08-06',
    end: '2026-08-12',
    progress: 72,
    color: '#1677ff',
    dependencies: ['discovery'],
  },
  {
    id: 'implementation',
    name: '组件实现',
    start: '2026-08-11',
    end: '2026-08-21',
    progress: 38,
    color: '#1677ff',
    dependencies: ['architecture'],
  },
  {
    id: 'verification',
    name: '集成验证',
    start: '2026-08-20',
    end: '2026-08-27',
    progress: 8,
    color: '#faad14',
    dependencies: ['implementation'],
  },
])

function handleTaskUpdate(event: GanttTaskUpdateEvent) {
  tasks.value = tasks.value.map((item) =>
    item.id === event.task.id
      ? {
          ...item,
          start: dayjs(event.start).format('YYYY-MM-DD'),
          end: dayjs(event.end).format('YYYY-MM-DD'),
        }
      : item
  )
}

function handleContextMenuSelect(event: GanttContextMenuSelectEvent) {
  if (event.item.key === 'markDone') {
    tasks.value = tasks.value.map((item) =>
      item.id === event.task.id
        ? { ...item, progress: 100, color: '#52c41a' }
        : item
    )
    message.success(`已标记完成「${event.task.name}」`)
    return
  }

  message.info(`查看任务「${event.task.name}」`)
}
</script>
