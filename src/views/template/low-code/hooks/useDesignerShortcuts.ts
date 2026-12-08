import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { message } from 'antdv-next'
import { ROOT_ID } from '../core/schema'
import { getLayout, mergeStyle } from '../core/runtime/style'
import type { DesignerApi } from './useDesigner'

export interface DesignerShortcutsOptions {
  designer: DesignerApi
  disabled?: () => boolean
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable="true"], .cm-editor'
    )
  )
}

/**
 * 设计器快捷键管理：
 * Ctrl/Cmd+Z 撤销、Ctrl/Cmd+Shift+Z / Ctrl+Y 重做、Ctrl/Cmd+S 保存草稿、
 * Ctrl/Cmd+C/V/D/A、Delete/Backspace 删除、Esc 取消选择、方向键微调/排序、Space 平移画布。
 */
export function useDesignerShortcuts(options: DesignerShortcutsOptions) {
  const { designer } = options
  const spacePressed = shallowRef(false)

  function moveSelected(
    direction: 'left' | 'right' | 'up' | 'down',
    fast: boolean
  ) {
    const ids = [...designer.selectedIds.value]
    if (!ids.length) return
    const doc = designer.activeDoc.value

    for (const id of ids) {
      const node = doc.getNode(id)
      if (!node || node.meta?.locked) continue
      const parentId = doc.getParentId(id)
      const parent = parentId === ROOT_ID ? undefined : doc.getNode(parentId)
      const layout = parent
        ? getLayout(mergeStyle(parent.style, designer.runtime.device.value))
        : 'block'

      if (layout === 'free' || node.style?.position === 'absolute') {
        const step = fast ? 10 : 1
        const left =
          Number(node.style?.left ?? 0) +
          (direction === 'left' ? -step : direction === 'right' ? step : 0)
        const top =
          Number(node.style?.top ?? 0) +
          (direction === 'up' ? -step : direction === 'down' ? step : 0)
        designer.updateNode(
          id,
          { style: { left, top } },
          { label: '微调位置', mergeKey: `nudge:${id}` }
        )
        continue
      }

      if (fast) {
        if (direction === 'up' || direction === 'left') {
          designer.sendToBack(id)
        } else {
          designer.bringToFront(id)
        }
      } else if (direction === 'up' || direction === 'left') {
        designer.reorderNode(id, 'up')
      } else {
        designer.reorderNode(id, 'down')
      }
    }
  }

  function onKeydown(event: KeyboardEvent) {
    if (options.disabled?.() || event.isComposing) return
    const isMod = event.ctrlKey || event.metaKey

    if (isMod && (event.key === 's' || event.key === 'S')) {
      event.preventDefault()
      if (designer.saveDraftNow()) {
        message.success('草稿已保存')
      }
      return
    }

    if (event.code === 'Space' && !isEditableTarget(event.target)) {
      if (!spacePressed.value) spacePressed.value = true
      event.preventDefault()
      return
    }

    if (isEditableTarget(event.target)) return

    switch (event.key) {
      case 'z':
      case 'Z':
        if (!isMod) return
        event.preventDefault()
        if (event.shiftKey) designer.redo()
        else designer.undo()
        return
      case 'y':
      case 'Y':
        if (!isMod) return
        event.preventDefault()
        designer.redo()
        return
      case 'c':
      case 'C':
        if (!isMod) return
        event.preventDefault()
        designer.copySelection()
        return
      case 'v':
      case 'V':
        if (!isMod) return
        event.preventDefault()
        designer.pasteClipboard()
        return
      case 'd':
      case 'D':
        if (!isMod) return
        event.preventDefault()
        designer.duplicateSelected()
        return
      case 'a':
      case 'A':
        if (!isMod) return
        event.preventDefault()
        designer.selectMany([...designer.activeDoc.value.getChildIds(ROOT_ID)])
        return
      case 'Delete':
      case 'Backspace':
        if (!designer.selectedIds.value.length) return
        event.preventDefault()
        designer.removeSelected()
        return
      case 'Escape':
        designer.clearSelection()
        designer.hoveredId.value = undefined
        return
      case 'ArrowUp':
        if (!designer.selectedIds.value.length) return
        event.preventDefault()
        moveSelected('up', event.shiftKey)
        return
      case 'ArrowDown':
        if (!designer.selectedIds.value.length) return
        event.preventDefault()
        moveSelected('down', event.shiftKey)
        return
      case 'ArrowLeft':
        if (!designer.selectedIds.value.length) return
        event.preventDefault()
        moveSelected('left', event.shiftKey)
        return
      case 'ArrowRight':
        if (!designer.selectedIds.value.length) return
        event.preventDefault()
        moveSelected('right', event.shiftKey)
        return
      default:
        break
    }
  }

  function onKeyup(event: KeyboardEvent) {
    if (event.code === 'Space') spacePressed.value = false
  }

  function onBlur() {
    spacePressed.value = false
  }

  onMounted(() => {
    window.addEventListener('keydown', onKeydown)
    window.addEventListener('keyup', onKeyup)
    window.addEventListener('blur', onBlur)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('keyup', onKeyup)
    window.removeEventListener('blur', onBlur)
  })

  return { spacePressed }
}
