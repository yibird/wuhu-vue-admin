export type {
  GanttContextMenuItem,
  GanttContextMenuItems,
  GanttContextMenuSelectEvent,
  GanttDragEndEvent,
  GanttDragMode,
  GanttInstance,
  GanttProps,
  GanttRow,
  GanttScrollEvent,
  GanttTask,
  GanttTaskDragEvent,
  GanttTaskId,
  GanttTaskUpdateEvent,
  GanttView,
} from '@wuhu-vue-ui/gantt'

export const Gantt = defineAsyncComponent(() => import('./src/gantt'))
