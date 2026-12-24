<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden">
    <div class="grid gap-6 shrink-0 border-0 b-b-1-secondary px-10 py-8">
      <div class="flex-between-center">
        <span class="text-12px text-muted">共 {{ nodeCount }} 个节点</span>
        <a-tooltip :title="allExpanded ? '全部收起' : '全部展开'">
          <button
            class="toolbar-icon-button-sm"
            type="button"
            @click="toggleExpandAll"
          >
            <Icon
              :name="
                allExpanded
                  ? 'i-lucide:chevrons-down-up'
                  : 'i-lucide:chevrons-up-down'
              "
              :size="14"
            />
          </button>
        </a-tooltip>
      </div>
      <a-input
        v-model:value="searchText"
        size="small"
        placeholder="筛选大纲节点…"
        allow-clear
      >
        <template #prefix>
          <Icon name="i-lucide:search" :size="12" class="text-muted" />
        </template>
      </a-input>
    </div>

    <div class="min-h-0 flex-1 w-full overflow-hidden">
      <Scrollbar class="h-full" :classes="{ wrap: 'overflow-x-hidden!' }">
        <div class="w-full min-w-0 box-border p-8">
          <a-tree
            v-if="treeData.length"
            class="lc-outline-tree"
            block-node
            :draggable="{ icon: false }"
            :tree-data="treeData"
            :selected-keys="selectedKeys"
            :expanded-keys="expandedKeys"
            :allow-drop="allowDrop"
            @select="onSelect"
            @expand="onExpand"
            @drop="onDrop"
            @right-click="onRightClick"
          >
            <template #switcherIcon="{ expanded }">
              <Icon
                name="i-lucide:chevron-right"
                :size="13"
                class="lc-outline-switcher transition-transform duration-150"
                :class="{ 'rotate-90': expanded }"
              />
            </template>
            <template
              #titleRender="{ key, title, icon, locked, hidden, condition }"
            >
              <span
                class="lc-outline-row"
                :class="{ 'is-hidden': hidden }"
                @pointerenter="designer.hoveredId.value = String(key)"
                @pointerleave="onRowLeave(String(key))"
              >
                <Icon
                  :name="icon || 'i-lucide:box'"
                  :size="14"
                  class="lc-outline-row__icon shrink-0"
                />
                <span class="min-w-0 flex-1 truncate">{{ title }}</span>
                <Icon
                  v-if="condition"
                  name="i-lucide:eye"
                  :size="12"
                  class="shrink-0 text-warning"
                />
                <Icon
                  v-if="locked"
                  name="i-lucide:lock"
                  :size="12"
                  class="shrink-0 text-muted"
                />
                <Icon
                  v-if="hidden"
                  name="i-lucide:eye-off"
                  :size="12"
                  class="shrink-0 text-muted"
                />
                <span class="lc-outline-row__actions" @click.stop>
                  <button
                    class="lc-outline-act"
                    type="button"
                    :title="hidden ? '显示' : '隐藏'"
                    @click="designer.toggleHidden(String(key))"
                  >
                    <Icon
                      :name="hidden ? 'i-lucide:eye' : 'i-lucide:eye-off'"
                      :size="12"
                    />
                  </button>
                  <button
                    class="lc-outline-act"
                    type="button"
                    title="复制"
                    @click="designer.duplicateNodes([String(key)])"
                  >
                    <Icon name="i-lucide:copy" :size="12" />
                  </button>
                  <button
                    class="lc-outline-act is-danger"
                    type="button"
                    title="删除"
                    @click="designer.removeNodes([String(key)])"
                  >
                    <Icon name="i-lucide:trash-2" :size="12" />
                  </button>
                </span>
              </span>
            </template>
          </a-tree>

          <div v-else class="p-24 text-center text-xs text-muted">
            画布暂无组件，可从「物料库」拖入或使用 AI 生成
          </div>
        </div>
      </Scrollbar>
    </div>

    <NodeContextMenu
      :open="menu.open"
      :x="menu.x"
      :y="menu.y"
      :node-id="menu.nodeId"
      @close="menu.open = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, shallowRef, watch } from 'vue'
import { Icon } from '@/components'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'

import { componentRegistry, registryVersion, ROOT_ID } from '../../core'
import { useDesignerContext } from '../../hooks'
import NodeContextMenu from '../canvas/node-context-menu.vue'

interface TreeItem {
  key: string
  title: string
  icon?: string
  locked?: boolean
  hidden?: boolean
  condition?: boolean
  children?: TreeItem[]
}

const designer = useDesignerContext()
const doc = computed(() => designer.activeDoc.value)

const selectedKeys = computed(() => [...designer.selectedIds.value])
const expandedKeys = shallowRef<string[]>(collectParentKeys())
const searchText = shallowRef('')
const menu = reactive<{ open: boolean; x: number; y: number; nodeId?: string }>(
  { open: false, x: 0, y: 0, nodeId: undefined }
)

function buildTreeItems(parentId: string, query: string): TreeItem[] {
  const result: TreeItem[] = []
  for (const id of doc.value.getChildIds(parentId)) {
    const node = doc.value.getNode(id)
    if (!node) continue
    const def = componentRegistry.getDefinition(node.type)
    const childIds = doc.value.getChildIds(id)
    const children = childIds.length ? buildTreeItems(id, query) : undefined
    const title = node.name || def?.title || node.type
    const matched =
      !query ||
      title.toLowerCase().includes(query) ||
      node.type.toLowerCase().includes(query) ||
      id.toLowerCase().includes(query)
    if (!matched && !children?.length) continue
    result.push({
      key: id,
      title,
      icon: def?.icon,
      locked: node.meta?.locked,
      hidden: node.meta?.hidden,
      condition: Boolean(node.condition?.visible),
      children: children?.length ? children : undefined,
    })
  }
  return result
}

const treeData = computed<TreeItem[]>(() => {
  doc.value.structureVersion.value
  registryVersion.value
  return buildTreeItems(ROOT_ID, searchText.value.trim().toLowerCase())
})

const nodeCount = computed(() => doc.value.size)

function collectParentKeys(): string[] {
  const keys: string[] = []
  doc.value.walk((node) => {
    if (doc.value.getChildIds(node.id).length) keys.push(node.id)
  })
  return keys
}

const allExpanded = computed(() => {
  doc.value.structureVersion.value
  const keys = collectParentKeys()
  return (
    keys.length > 0 && keys.every((key) => expandedKeys.value.includes(key))
  )
})

function toggleExpandAll() {
  expandedKeys.value = allExpanded.value ? [] : collectParentKeys()
}

function onExpand(keys: (string | number)[]) {
  expandedKeys.value = keys.map(String)
}

function onSelect(keys: (string | number)[]) {
  designer.selectMany(keys.map(String))
}

function onRowLeave(id: string) {
  if (designer.hoveredId.value === id) {
    designer.hoveredId.value = undefined
  }
}

interface TreeDragInfo {
  node?: { key: string | number; pos?: string }
  dropNode?: { key: string | number; pos?: string }
  dragNode?: { key: string | number }
  dropPosition?: number
  dropToGap?: boolean
}

function keyOf(node?: { key: string | number }) {
  return node ? String(node.key) : undefined
}

function allowDrop(info: TreeDragInfo) {
  const dragId = keyOf(info.dragNode)
  const dropId = keyOf(info.dropNode ?? info.node)
  if (!dragId || !dropId || dragId === dropId) return false
  if (!doc.value.has(dragId) || !doc.value.has(dropId)) return false
  if (doc.value.contains(dragId, dropId)) return false
  // @v-c/tree allowDrop 传入 dropPosition: -1（前）/ 1（后）表示同级缝隙插入，0 表示放入子节点
  if (info.dropToGap || info.dropPosition === -1 || info.dropPosition === 1) {
    return true
  }
  const dropNode = doc.value.getNode(dropId)
  return Boolean(
    dropNode && componentRegistry.getDefinition(dropNode.type)?.acceptsChildren
  )
}

function onDrop(info: TreeDragInfo) {
  const dragId = keyOf(info.dragNode)
  const dropNode = info.dropNode ?? info.node
  const dropId = keyOf(dropNode)
  if (!dragId || !dropId || dragId === dropId) return
  if (!doc.value.has(dragId) || !doc.value.has(dropId)) return
  if (doc.value.contains(dragId, dropId)) return

  if (info.dropToGap) {
    const parts = String(dropNode?.pos ?? '').split('-')
    const relative =
      info.dropPosition !== undefined && parts.length
        ? info.dropPosition - Number(parts[parts.length - 1] ?? 0)
        : 0
    const parentId = doc.value.getParentId(dropId)
    const targetIndex = doc.value.indexOf(dropId) + (relative > 0 ? 1 : 0)
    designer.moveNode(dragId, parentId, targetIndex)
    return
  }

  const target = doc.value.getNode(dropId)
  if (
    !target ||
    !componentRegistry.getDefinition(target.type)?.acceptsChildren
  ) {
    return
  }
  designer.moveNode(dragId, dropId, doc.value.getChildIds(dropId).length)
}

function onRightClick(info: {
  event: MouseEvent
  node: { key: string | number }
}) {
  info.event.preventDefault()
  const id = String(info.node.key)
  designer.select(id)
  menu.open = true
  menu.x = info.event.clientX
  menu.y = info.event.clientY
  menu.nodeId = id
}

watch(selectedKeys, (ids) => {
  const next = new Set(expandedKeys.value)
  for (const id of ids) {
    let parent = doc.value.getParentId(id)
    while (parent !== ROOT_ID) {
      next.add(parent)
      parent = doc.value.getParentId(parent)
    }
  }
  expandedKeys.value = [...next]
})

watch(
  () => designer.activePageId.value,
  () => {
    expandedKeys.value = collectParentKeys()
  }
)
</script>

<style scoped lang="less">
.lc-outline-tree {
  background: transparent;

  :deep(.ant-tree-list-holder-inner) {
    gap: 1px;
  }

  :deep(.ant-tree-treenode) {
    align-items: center;
    width: 100%;
    padding: 0;
    border-radius: 6px;
    transition: background-color 140ms ease;

    &:hover {
      background: rgb(var(--w-bg-hover));
    }

    &.ant-tree-treenode-selected {
      background: rgb(var(--w-color-primary) / 10%);
    }
  }

  :deep(.ant-tree-indent-unit) {
    position: relative;
    width: 14px;

    &::before {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 7px;
      width: 1px;
      content: '';
      background: rgb(var(--w-border-secondary) / 80%);
    }
  }

  :deep(.ant-tree-switcher) {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 28px;
    line-height: 28px;
    color: rgb(var(--w-text-muted));
    background: transparent;
  }

  :deep(.ant-tree-switcher-noop) {
    width: 12px;
  }

  :deep(.ant-tree-node-content-wrapper) {
    display: flex;
    flex: 1;
    align-items: center;
    min-width: 0;
    min-height: 28px;
    padding: 0 6px 0 2px;
    line-height: 28px;
    background: transparent !important;
    border-radius: 6px;

    &:hover {
      background: transparent !important;
    }

    &.ant-tree-node-selected {
      font-weight: 500;
      color: rgb(var(--w-color-primary));
      background: transparent !important;
    }
  }

  :deep(.ant-tree-title) {
    display: block;
    flex: 1;
    min-width: 0;
  }

  :deep(.ant-tree-drop-indicator) {
    height: 2px !important;
    background-color: rgb(var(--w-color-primary)) !important;
    border-radius: 999px;
  }
}

.lc-outline-switcher {
  color: rgb(var(--w-text-muted));
}

.lc-outline-row {
  display: flex;
  gap: 6px;
  align-items: center;
  width: 100%;
  min-width: 0;
  font-size: 13px;
  cursor: grab;

  &:active {
    cursor: grabbing;
  }

  &.is-hidden {
    color: rgb(var(--w-text-muted));
    text-decoration: line-through;
  }
}

.lc-outline-row__icon {
  color: rgb(var(--w-text-secondary));
}

:deep(.ant-tree-node-selected) .lc-outline-row__icon {
  color: rgb(var(--w-color-primary));
}

.lc-outline-row__actions {
  display: none;
  flex: none;
  gap: 2px;
  align-items: center;
  margin-left: auto;
}

:deep(.ant-tree-treenode:hover) .lc-outline-row__actions {
  display: inline-flex;
}

.lc-outline-act {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 4px;

  &:hover {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 10%);
  }

  &.is-danger:hover {
    color: rgb(var(--w-color-error));
    background: rgb(var(--w-color-error) / 10%);
  }
}
</style>
