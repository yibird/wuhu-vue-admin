import dayjs from 'dayjs'
import { taskDateTimeFormat } from '../../constants'
import type { Task, TaskStatusValue } from '../types'

export function getTaskDateRange(task: Task) {
  const dueDate = dayjs(task.dueDate)
  const fallbackEnd = dayjs().add(7, 'day')
  const end = (dueDate.isValid() ? dueDate : fallbackEnd).startOf('day')
  const createDate = dayjs(task.startDate ?? task.createTime)
  const fallbackDays = getFallbackDurationDays(task.status)
  const start = (
    createDate.isValid() && createDate.isBefore(end)
      ? createDate
      : end.subtract(fallbackDays, 'day')
  ).startOf('day')

  return {
    start: start.format('YYYY-MM-DD'),
    end: end.isAfter(start)
      ? end.format('YYYY-MM-DD')
      : start.add(1, 'day').format('YYYY-MM-DD'),
  }
}

export function statusProgress(status: TaskStatusValue) {
  const progressMap: Record<TaskStatusValue, number> = {
    1: 55,
    2: 100,
    3: 35,
    4: 18,
  }
  return progressMap[status]
}

export function taskProgress(task: Task) {
  return typeof task.progress === 'number'
    ? normalizeProgress(task.progress)
    : statusProgress(task.status)
}

export function normalizeProgress(progress: number) {
  return Math.min(100, Math.max(0, Math.round(progress)))
}

export function statusTaskColor(status: TaskStatusValue) {
  const colorMap: Record<TaskStatusValue, string> = {
    1: '#1677ff',
    2: '#52c41a',
    3: '#faad14',
    4: '#ff4d4f',
  }
  return colorMap[status]
}

export function statusBarClass(status: TaskStatusValue) {
  const classMap: Record<TaskStatusValue, string> = {
    1: 'bg-primary',
    2: 'bg-success',
    3: 'bg-warning',
    4: 'bg-error',
  }
  return classMap[status]
}

export function createTaskId(items: Task[]) {
  return Math.max(0, ...items.map((item) => item.id)) + 1
}

export function shiftTaskDate(value: string, days: number) {
  const date = dayjs(value)
  return date.isValid()
    ? date.add(days, 'day').format(taskDateTimeFormat)
    : value
}

function getFallbackDurationDays(status: TaskStatusValue) {
  const durationMap: Record<TaskStatusValue, number> = {
    1: 8,
    2: 5,
    3: 10,
    4: 12,
  }
  return durationMap[status]
}
