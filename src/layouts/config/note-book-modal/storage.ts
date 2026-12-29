import { isBool, isRecord, isString } from '@/utils/is'
import type { NoteItem, NotebookStorage } from './types'

const storageKey = 'wuhu-note-book-items'

function isNoteItem(value: unknown): value is NoteItem {
  if (!isRecord(value)) return false
  return (
    isString(value.id) &&
    isString(value.title) &&
    isString(value.content) &&
    isBool(value.pinned) &&
    isString(value.updatedAt)
  )
}

export function createNotebookStorage(): NotebookStorage {
  return {
    read() {
      if (typeof window === 'undefined') return []
      try {
        const rawValue = window.localStorage.getItem(storageKey)
        if (!rawValue) return []
        const payload: unknown = JSON.parse(rawValue)
        return Array.isArray(payload) ? payload.filter(isNoteItem) : []
      } catch {
        return []
      }
    },
    write(items) {
      if (typeof window === 'undefined') return
      window.localStorage.setItem(storageKey, JSON.stringify(items))
    },
  }
}
