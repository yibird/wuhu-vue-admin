import { computed, onScopeDispose, shallowRef } from 'vue'
import { debounce } from 'es-toolkit/function/debounce'
import dayjs from 'dayjs'
import { createNotebookStorage } from '../storage'

import type { NoteItem, NotebookStorage } from '../types'

function createId() {
  return `note-${crypto.randomUUID()}`
}

function createDefaultNotes(): NoteItem[] {
  const updatedAt = dayjs().format('YYYY-MM-DD HH:mm:ss')
  return [
    {
      id: createId(),
      title: '今日跟进',
      content: '客户转化报表导出后，核对华南区发票归档与活动素材下载状态。',
      pinned: true,
      updatedAt,
    },
    {
      id: createId(),
      title: '发布检查',
      content: '确认任务中心、下载中心、记事本入口在顶部工具栏都可打开。',
      pinned: false,
      updatedAt,
    },
  ]
}

function getLeadingPinnedCount(items: readonly NoteItem[]) {
  const index = items.findIndex((item) => !item.pinned)
  return index === -1 ? items.length : index
}

/**
 * 将当前可见列表的新顺序合并回完整笔记列表
 *
 * 搜索态下拖拽只调整命中项之间的相对位置，未命中项保持原有槽位。
 */
export function mergeNoteOrder(
  items: readonly NoteItem[],
  visibleIds: readonly string[]
): readonly NoteItem[] {
  if (visibleIds.length < 2) return items

  const visibleSet = new Set(visibleIds)
  if (visibleSet.size !== visibleIds.length) return items

  const itemMap = new Map(items.map((item) => [item.id, item]))
  const orderedVisible: NoteItem[] = []
  for (const id of visibleIds) {
    const note = itemMap.get(id)
    if (!note) return items
    orderedVisible.push(note)
  }

  let cursor = 0
  let changed = false
  const nextItems = items.map((item) => {
    if (!visibleSet.has(item.id)) return item
    const nextItem = orderedVisible[cursor++]
    if (nextItem.id !== item.id) changed = true
    return nextItem
  })

  return changed ? nextItems : items
}

export function useNotebook(
  storage: NotebookStorage = createNotebookStorage()
) {
  const storedNotes = storage.read()
  const notes = shallowRef<NoteItem[]>(
    storedNotes.length ? storedNotes : createDefaultNotes()
  )
  const activeId = shallowRef(notes.value[0]?.id ?? '')
  const keyword = shallowRef('')

  const filteredNotes = computed(() => {
    const value = keyword.value.trim().toLowerCase()
    if (!value) return notes.value
    return notes.value.filter((note) =>
      `${note.title} ${note.content}`.toLowerCase().includes(value)
    )
  })

  const activeNote = computed(() => {
    return (
      notes.value.find((note) => note.id === activeId.value) ??
      filteredNotes.value[0] ??
      null
    )
  })

  const noteCountLabel = computed(() => {
    const pinnedCount = notes.value.filter((note) => note.pinned).length
    return `${notes.value.length} 条笔记 · ${pinnedCount} 条置顶`
  })

  const flushWrite = debounce((items: NoteItem[]) => {
    storage.write(items)
  }, 300)

  onScopeDispose(() => {
    flushWrite.flush()
  })

  function persist(items: NoteItem[], immediate = false) {
    notes.value = items
    if (immediate) {
      flushWrite.cancel()
      storage.write(items)
      return
    }
    flushWrite(items)
  }

  function updateNote(id: string, patch: Partial<NoteItem>) {
    const updatedAt = dayjs().format('YYYY-MM-DD HH:mm:ss')
    persist(
      notes.value.map((note) =>
        note.id === id ? { ...note, ...patch, updatedAt } : note
      )
    )
  }

  function addNote() {
    const note: NoteItem = {
      id: createId(),
      title: '未命名笔记',
      content: '',
      pinned: false,
      updatedAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    }
    const insertIndex = getLeadingPinnedCount(notes.value)
    persist(
      [
        ...notes.value.slice(0, insertIndex),
        note,
        ...notes.value.slice(insertIndex),
      ],
      true
    )
    activeId.value = note.id
  }

  function selectNote(id: string) {
    activeId.value = id
  }

  function reorderNotes(visibleIds: readonly string[]) {
    const nextNotes = mergeNoteOrder(notes.value, visibleIds)
    if (nextNotes === notes.value) return
    persist([...nextNotes], true)
  }

  function togglePin(note: NoteItem) {
    const current = notes.value.find((item) => item.id === note.id)
    if (!current) return

    const updatedAt = dayjs().format('YYYY-MM-DD HH:mm:ss')
    const pinned = !current.pinned
    const updated: NoteItem = { ...current, pinned, updatedAt }
    const rest = notes.value.filter((item) => item.id !== note.id)
    const insertIndex = pinned ? 0 : getLeadingPinnedCount(rest)
    persist(
      [...rest.slice(0, insertIndex), updated, ...rest.slice(insertIndex)],
      true
    )
  }

  function deleteNote(note: NoteItem) {
    persist(
      notes.value.filter((item) => item.id !== note.id),
      true
    )
    activeId.value = filteredNotes.value[0]?.id ?? notes.value[0]?.id ?? ''
  }

  return {
    activeId,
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
  }
}
