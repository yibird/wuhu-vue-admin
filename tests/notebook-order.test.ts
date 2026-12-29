import assert from 'node:assert/strict'
import test from 'node:test'
import { effectScope } from 'vue'
import {
  mergeNoteOrder,
  useNotebook,
} from '@/layouts/config/note-book-modal/hooks/use-notebook'
import type {
  NoteItem,
  NotebookStorage,
} from '@/layouts/config/note-book-modal/types'

function createNote(
  id: string,
  title: string,
  options: Partial<NoteItem> = {}
): NoteItem {
  return {
    id,
    title,
    content: options.content ?? '',
    pinned: options.pinned ?? false,
    updatedAt: options.updatedAt ?? '2026-12-29 10:00:00',
  }
}

function createMemoryStorage(initial: NoteItem[] = []): {
  storage: NotebookStorage
  readSaved: () => NoteItem[]
  writeCount: () => number
} {
  let current = initial.map((item) => ({ ...item }))
  let writes = 0

  return {
    storage: {
      read: () => current.map((item) => ({ ...item })),
      write: (items) => {
        writes += 1
        current = items.map((item) => ({ ...item }))
      },
    },
    readSaved: () => current.map((item) => ({ ...item })),
    writeCount: () => writes,
  }
}

test('mergeNoteOrder 调整可见项顺序并保留未命中项槽位', () => {
  const items = [
    createNote('a', 'A'),
    createNote('b', 'B'),
    createNote('c', 'C'),
    createNote('d', 'D'),
  ]

  assert.deepEqual(
    mergeNoteOrder(items, ['d', 'a']).map((item) => item.id),
    ['d', 'b', 'c', 'a']
  )
})

test('mergeNoteOrder 在顺序未变、存在重复或未知 id 时返回原数组引用', () => {
  const items = [createNote('a', 'A'), createNote('b', 'B')]

  assert.equal(mergeNoteOrder(items, ['a']), items)
  assert.equal(mergeNoteOrder(items, ['a', 'b']), items)
  assert.equal(mergeNoteOrder(items, ['a', 'a']), items)
  assert.equal(mergeNoteOrder(items, ['a', 'missing']), items)
})

test('useNotebook 拖拽重排会立即持久化，且编辑内容与刷新不会打乱顺序', () => {
  const initial = [
    createNote('p1', '今日跟进', {
      pinned: true,
      updatedAt: '2026-12-29 10:00:00',
    }),
    createNote('n1', '发布检查', {
      pinned: false,
      updatedAt: '2026-12-29 09:00:00',
    }),
  ]
  const memory = createMemoryStorage(initial)
  const scope = effectScope()

  try {
    const notebook = scope.run(() => useNotebook(memory.storage))!
    notebook.reorderNotes(['n1', 'p1'])

    assert.deepEqual(
      notebook.filteredNotes.value.map((item) => item.id),
      ['n1', 'p1']
    )
    assert.deepEqual(
      memory.readSaved().map((item) => item.id),
      ['n1', 'p1']
    )
    assert.equal(memory.writeCount(), 1)

    // 置顶状态不应被拖拽静默篡改
    assert.equal(notebook.filteredNotes.value[0].pinned, false)
    assert.equal(notebook.filteredNotes.value[1].pinned, true)

    // 编辑内容应保持当前手动顺序
    notebook.updateNote('p1', { content: '已更新内容' })
    assert.deepEqual(
      notebook.filteredNotes.value.map((item) => item.id),
      ['n1', 'p1']
    )
  } finally {
    scope.stop()
  }

  // 重新初始化时仍应保持持久化后的手动顺序
  const reloadScope = effectScope()
  try {
    const reloaded = reloadScope.run(() => useNotebook(memory.storage))!
    assert.deepEqual(
      reloaded.filteredNotes.value.map((item) => item.id),
      ['n1', 'p1']
    )
  } finally {
    reloadScope.stop()
  }
})

test('useNotebook 搜索态下拖拽重排保留隐藏笔记位置', () => {
  const memory = createMemoryStorage([
    createNote('a', '项目周报'),
    createNote('b', '个人采购'),
    createNote('c', '项目复盘'),
  ])
  const scope = effectScope()

  try {
    const notebook = scope.run(() => useNotebook(memory.storage))!
    notebook.keyword.value = '项目'
    assert.deepEqual(
      notebook.filteredNotes.value.map((item) => item.id),
      ['a', 'c']
    )

    notebook.reorderNotes(['c', 'a'])
    notebook.keyword.value = ''

    assert.deepEqual(
      notebook.filteredNotes.value.map((item) => item.id),
      ['c', 'b', 'a']
    )
  } finally {
    scope.stop()
  }
})

test('useNotebook 新建与置顶切换维持顶部置顶区插入规则', () => {
  const memory = createMemoryStorage([
    createNote('p1', '置顶一', { pinned: true }),
    createNote('n1', '普通一', { pinned: false }),
    createNote('n2', '普通二', { pinned: false }),
  ])
  const scope = effectScope()

  try {
    const notebook = scope.run(() => useNotebook(memory.storage))!

    notebook.addNote()
    assert.deepEqual(
      notebook.filteredNotes.value.map((item) => item.pinned),
      [true, false, false, false]
    )
    assert.equal(notebook.filteredNotes.value[0].id, 'p1')
    assert.equal(notebook.filteredNotes.value[1].id, notebook.activeId.value)

    const target = notebook.filteredNotes.value.find(
      (item) => item.id === 'n2'
    )!
    notebook.togglePin(target)
    assert.equal(notebook.filteredNotes.value[0].id, 'n2')
    assert.equal(notebook.filteredNotes.value[0].pinned, true)
    assert.equal(notebook.filteredNotes.value[1].id, 'p1')

    notebook.togglePin(notebook.filteredNotes.value[0])
    assert.equal(notebook.filteredNotes.value[0].id, 'p1')
    assert.equal(notebook.filteredNotes.value[1].id, 'n2')
    assert.equal(notebook.filteredNotes.value[1].pinned, false)
  } finally {
    scope.stop()
  }
})
