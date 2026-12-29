import { shallowRef, triggerRef } from 'vue'
import { isObject } from '@/utils/is'
import type { ShallowRef } from 'vue'
import type {
  ComponentSchema,
  EventFlowNode,
  EventSchema,
  FlatNodeRecord,
  NodeConditionSchema,
  NodeMetaSchema,
  StyleSchema,
} from './types'

/**
 * 虚拟根节点 ID
 */
export const ROOT_ID = '__root__'

/**
 * 节点补丁（props / style / bindings / condition / meta 为键级合并，undefined 表示移除键）
 */
export interface NodePatch {
  name?: string
  props?: Record<string, unknown>
  style?: Partial<StyleSchema>
  bindings?: Record<string, string | undefined>
  events?: EventSchema[]
  condition?: Partial<NodeConditionSchema>
  meta?: Partial<NodeMetaSchema>
}

/**
 * 历史记录条目
 */
export interface HistoryRecord {
  label: string
  undo: () => void
  redo: () => void
  mergeKey?: string
  timestamp: number
}

/**
 * 深拷贝纯 JSON 数据
 */
export function clonePlain<T>(value: T): T {
  if (!isObject(value)) return value
  if (Array.isArray(value)) {
    return value.map((item) => clonePlain(item)) as unknown as T
  }
  const result: Record<string, unknown> = {}
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (item !== undefined) {
      result[key] = clonePlain(item)
    }
  }
  return result as T
}

let idCounter = 0

/**
 * 生成全局唯一节点 ID
 */
export function createNodeId(prefix = 'node'): string {
  idCounter += 1
  const clean = prefix.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'node'
  const random = Math.random().toString(36).slice(2, 6)
  return `${clean}-${Date.now().toString(36)}-${idCounter.toString(36)}${random}`
}

function remapFlowTargets(
  flow: NonNullable<ComponentSchema['events']>[number]['flow'],
  idMap: Map<string, string>
) {
  if (!flow?.length) return
  for (const node of flow) {
    if (
      node.type === 'componentMethod' &&
      typeof node.config?.targetNodeId === 'string'
    ) {
      const mapped = idMap.get(node.config.targetNodeId)
      if (mapped) node.config.targetNodeId = mapped
    }
    remapFlowTargets(node.trueBranch, idMap)
    remapFlowTargets(node.falseBranch, idMap)
    remapFlowTargets(node.okBranch, idMap)
    remapFlowTargets(node.cancelBranch, idMap)
    remapFlowTargets(node.successBranch, idMap)
    remapFlowTargets(node.errorBranch, idMap)
  }
}

function remapSubtreeFlowTargets(
  node: ComponentSchema,
  idMap: Map<string, string>
) {
  if (node.events?.length) {
    for (const ev of node.events) {
      remapFlowTargets(ev.flow, idMap)
    }
  }
  node.children?.forEach((child) => remapSubtreeFlowTargets(child, idMap))
}

/**
 * 批量深拷贝树形组件列表并共享新旧 ID 映射（同时重映射跨树与外部事件流中的 targetNodeId）
 */
export function cloneComponentTrees(
  sources: ComponentSchema[],
  options: {
    idFactory?: (type: string) => string
    extraFlows?: Array<EventFlowNode[] | undefined>
  } = {}
): ComponentSchema[] {
  const idFactory = options.idFactory ?? ((type) => createNodeId(type))
  const idMap = new Map<string, string>()
  const cloneOne = (current: ComponentSchema): ComponentSchema => {
    const nextId = idFactory(current.type)
    idMap.set(current.id, nextId)
    const clone: ComponentSchema = {
      id: nextId,
      type: current.type,
    }
    if (current.name !== undefined) clone.name = current.name
    if (current.props) clone.props = clonePlain(current.props)
    if (current.bindings) clone.bindings = { ...current.bindings }
    if (current.style) clone.style = clonePlain(current.style)
    if (current.events) clone.events = clonePlain(current.events)
    if (current.condition) clone.condition = { ...current.condition }
    if (current.meta) clone.meta = { ...current.meta }
    if (current.children?.length) {
      clone.children = current.children.map((child) => cloneOne(child))
    }
    return clone
  }
  const cloned = sources.map((source) => cloneOne(source))
  for (const tree of cloned) {
    remapSubtreeFlowTargets(tree, idMap)
  }
  if (options.extraFlows?.length) {
    for (const flow of options.extraFlows) {
      remapFlowTargets(flow, idMap)
    }
  }
  return cloned
}

/**
 * 深拷贝树形组件节点并重新分配所有节点 ID（同步重映射子树内部的事件流目标节点 ID）
 */
export function cloneComponentTree(
  source: ComponentSchema,
  idFactory: (type: string) => string = (type) => createNodeId(type)
): ComponentSchema {
  return cloneComponentTrees([source], { idFactory })[0]
}

/**
 * 收集树形节点的所有 ID
 */
export function collectTreeIds(node: ComponentSchema): string[] {
  const ids: string[] = []
  const visit = (current: ComponentSchema) => {
    ids.push(current.id)
    current.children?.forEach(visit)
  }
  visit(node)
  return ids
}

function mergeRecord<T extends Record<string, unknown>>(
  base: T | undefined,
  patch: Record<string, unknown>
): T | undefined {
  const next: Record<string, unknown> = base ? { ...base } : {}
  for (const [key, val] of Object.entries(patch)) {
    if (val === undefined) {
      delete next[key]
    } else {
      next[key] = clonePlain(val)
    }
  }
  return Object.keys(next).length ? (next as T) : undefined
}

/**
 * 细粒度响应式页面文档存储（PageDocumentStore）。
 *
 * 设计亮点：
 * 1. 节点以扁平化 `Map<id, ShallowRef<FlatNodeRecord>>` 存储，修改单节点属性时仅触发该节点的 Vue 重渲染（O(1) 粒度）。
 * 2. 父子关系由 `parentMap` 与 `childrenMap<parentId, ShallowRef<string[]>>` 维护，移动/插入/删除/祖先判定全为 O(1)，无需重建索引。
 * 3. `toTree()` 随时无损导出标准树形 `ComponentSchema[]`，保证 Schema 作为唯一事实来源。
 */
export class PageDocumentStore {
  private readonly nodeRefs = new Map<string, ShallowRef<FlatNodeRecord>>()
  private readonly childrenRefs = new Map<string, ShallowRef<string[]>>()
  private readonly parentMap = new Map<string, string>()

  /**
   * 结构版本号（仅在增删移动节点时递增，供大纲树/节点数统计等订阅）
   */
  readonly structureVersion = shallowRef(0)

  constructor(initialTree: ComponentSchema[] = []) {
    this.childrenRefs.set(ROOT_ID, shallowRef<string[]>([]))
    this.replaceAll(initialTree)
  }

  /**
   * 用新的组件树替换整页内容
   */
  replaceAll(tree: ComponentSchema[]) {
    this.nodeRefs.clear()
    this.parentMap.clear()
    this.childrenRefs.clear()
    this.childrenRefs.set(ROOT_ID, shallowRef<string[]>([]))

    const rootIds: string[] = []
    for (const node of tree) {
      this.hydrateSubtree(node, ROOT_ID)
      rootIds.push(node.id)
    }
    this.childrenRefs.get(ROOT_ID)!.value = rootIds
    this.bumpStructure()
  }

  private hydrateSubtree(tree: ComponentSchema, parentId: string) {
    const { children, ...rest } = tree
    const record: FlatNodeRecord = clonePlain(rest)
    this.nodeRefs.set(record.id, shallowRef(record))
    this.parentMap.set(record.id, parentId)

    const childIds: string[] = []
    if (children?.length) {
      for (const child of children) {
        this.hydrateSubtree(child, record.id)
        childIds.push(child.id)
      }
    }
    this.childrenRefs.set(record.id, shallowRef(childIds))
  }

  /**
   * 响应式获取节点 ShallowRef（供单节点细粒度订阅）
   */
  getNodeRef(id: string): ShallowRef<FlatNodeRecord> | undefined {
    return this.nodeRefs.get(id)
  }

  /**
   * 读取节点当前快照
   */
  getNode(id: string): FlatNodeRecord | undefined {
    return this.nodeRefs.get(id)?.value
  }

  /**
   * 判断节点是否存在
   */
  has(id: string): boolean {
    return this.nodeRefs.has(id)
  }

  /**
   * 响应式获取指定父节点的直接子节点 ID 列表 Ref
   */
  getChildrenRef(parentId: string): ShallowRef<string[]> {
    let refItem = this.childrenRefs.get(parentId)
    if (!refItem) {
      refItem = shallowRef<string[]>([])
      this.childrenRefs.set(parentId, refItem)
    }
    return refItem
  }

  /**
   * 获取指定父节点的直接子节点 ID 数组
   */
  getChildIds(parentId: string = ROOT_ID): readonly string[] {
    return this.childrenRefs.get(parentId)?.value ?? []
  }

  /**
   * 获取父节点 ID（顶层节点返回 ROOT_ID）
   */
  getParentId(id: string): string {
    return this.parentMap.get(id) ?? ROOT_ID
  }

  /**
   * 获取节点在兄弟列表中的索引
   */
  indexOf(id: string): number {
    const parentId = this.getParentId(id)
    return this.getChildIds(parentId).indexOf(id)
  }

  /**
   * 获取从根到当前节点的路径 ID 列表（不含 ROOT_ID）
   */
  getPath(id: string): string[] {
    const path: string[] = []
    let current: string | undefined = id
    while (current && current !== ROOT_ID) {
      path.unshift(current)
      current = this.parentMap.get(current)
    }
    return path
  }

  /**
   * 判断 ancestorId 是否为 targetId 的祖先
   */
  contains(ancestorId: string, targetId: string): boolean {
    let current = this.parentMap.get(targetId)
    while (current && current !== ROOT_ID) {
      if (current === ancestorId) return true
      current = this.parentMap.get(current)
    }
    return false
  }

  /**
   * 收集某节点及其全部后代的 ID 集合
   */
  collectSubtreeIds(id: string, target = new Set<string>()): Set<string> {
    if (!this.nodeRefs.has(id)) return target
    target.add(id)
    for (const childId of this.getChildIds(id)) {
      this.collectSubtreeIds(childId, target)
    }
    return target
  }

  /**
   * 页面总节点数
   */
  get size(): number {
    this.structureVersion.value
    return this.nodeRefs.size
  }

  /**
   * 遍历全部节点
   */
  walk(
    visitor: (node: FlatNodeRecord, parentId: string, depth: number) => void
  ) {
    const visit = (parentId: string, depth: number) => {
      for (const childId of this.getChildIds(parentId)) {
        const node = this.getNode(childId)
        if (!node) continue
        visitor(node, parentId, depth)
        visit(childId, depth + 1)
      }
    }
    visit(ROOT_ID, 0)
  }

  /**
   * 将单个节点及其子树序列化为标准 ComponentSchema
   */
  toSubtree(id: string): ComponentSchema | undefined {
    const record = this.getNode(id)
    if (!record) return undefined
    const tree: ComponentSchema = clonePlain(record)
    const childIds = this.getChildIds(id)
    if (childIds.length) {
      tree.children = childIds
        .map((childId) => this.toSubtree(childId))
        .filter((item): item is ComponentSchema => !!item)
    }
    return tree
  }

  /**
   * 将整页导出为标准树形 ComponentSchema[]
   */
  toTree(): ComponentSchema[] {
    return this.getChildIds(ROOT_ID)
      .map((id) => this.toSubtree(id))
      .filter((item): item is ComponentSchema => !!item)
  }

  /**
   * 插入完整子树到指定父级指定位置
   */
  insertTree(
    tree: ComponentSchema,
    parentId: string = ROOT_ID,
    index?: number
  ) {
    const safeParent =
      parentId === ROOT_ID || this.nodeRefs.has(parentId) ? parentId : ROOT_ID
    this.hydrateSubtree(tree, safeParent)

    const listRef = this.getChildrenRef(safeParent)
    const next = [...listRef.value]
    const pos =
      index === undefined || index < 0 || index > next.length
        ? next.length
        : index
    next.splice(pos, 0, tree.id)
    listRef.value = next
    this.bumpStructure()
  }

  /**
   * 移除节点及其子树，返回被移除前的快照与位置（用于精确撤销）
   */
  removeSubtree(
    id: string
  ): { tree: ComponentSchema; parentId: string; index: number } | undefined {
    const tree = this.toSubtree(id)
    if (!tree) return undefined

    const parentId = this.getParentId(id)
    const listRef = this.getChildrenRef(parentId)
    const index = listRef.value.indexOf(id)
    if (index < 0) return undefined

    const next = [...listRef.value]
    next.splice(index, 1)
    listRef.value = next

    const subtreeIds = this.collectSubtreeIds(id)
    for (const nodeId of subtreeIds) {
      this.nodeRefs.delete(nodeId)
      this.parentMap.delete(nodeId)
      this.childrenRefs.delete(nodeId)
    }
    this.bumpStructure()
    return { tree, parentId, index }
  }

  /**
   * 移动节点到目标父级和索引
   */
  moveNode(id: string, targetParentId: string, targetIndex: number): boolean {
    if (!this.nodeRefs.has(id)) return false
    if (id === targetParentId || this.contains(id, targetParentId)) return false
    const safeParent =
      targetParentId === ROOT_ID || this.nodeRefs.has(targetParentId)
        ? targetParentId
        : ROOT_ID

    const fromParentId = this.getParentId(id)
    const fromRef = this.getChildrenRef(fromParentId)
    const fromIndex = fromRef.value.indexOf(id)
    if (fromIndex < 0) return false

    if (fromParentId === safeParent) {
      const next = [...fromRef.value]
      next.splice(fromIndex, 1)
      let insertAt = targetIndex
      if (targetIndex > fromIndex) insertAt -= 1
      insertAt = Math.max(0, Math.min(insertAt, next.length))
      if (insertAt === fromIndex) return false
      next.splice(insertAt, 0, id)
      fromRef.value = next
      this.bumpStructure()
      return true
    }

    const nextFrom = [...fromRef.value]
    nextFrom.splice(fromIndex, 1)
    fromRef.value = nextFrom

    const toRef = this.getChildrenRef(safeParent)
    const nextTo = [...toRef.value]
    const clamped = Math.max(0, Math.min(targetIndex, nextTo.length))
    nextTo.splice(clamped, 0, id)
    toRef.value = nextTo
    this.parentMap.set(id, safeParent)
    this.bumpStructure()
    return true
  }

  /**
   * 更新单个节点属性（仅触发该节点的响应式更新，O(1) 渲染开销）
   */
  patchNode(id: string, patch: NodePatch): FlatNodeRecord | undefined {
    const nodeRef = this.nodeRefs.get(id)
    if (!nodeRef) return undefined
    const prev = nodeRef.value
    const next: FlatNodeRecord = { ...prev }

    if ('name' in patch) {
      next.name = patch.name?.trim() ? patch.name : undefined
    }
    if (patch.props) {
      next.props = mergeRecord(prev.props, patch.props)
    }
    if (patch.style) {
      next.style = mergeRecord(
        prev.style as Record<string, unknown> | undefined,
        patch.style as Record<string, unknown>
      ) as StyleSchema | undefined
    }
    if (patch.bindings) {
      next.bindings = mergeRecord(prev.bindings, patch.bindings) as
        | Record<string, string>
        | undefined
    }
    if ('events' in patch) {
      next.events = patch.events?.length ? clonePlain(patch.events) : undefined
    }
    if (patch.condition) {
      next.condition = mergeRecord(
        prev.condition as Record<string, unknown> | undefined,
        patch.condition as Record<string, unknown>
      ) as NodeConditionSchema | undefined
    }
    if (patch.meta) {
      next.meta = mergeRecord(
        prev.meta as Record<string, unknown> | undefined,
        patch.meta as Record<string, unknown>
      ) as NodeMetaSchema | undefined
    }

    nodeRef.value = next
    // 名称/锁定/隐藏变更会影响大纲树，通知轻量结构刷新
    if ('name' in patch || patch.meta || patch.condition) {
      this.bumpStructure()
    }
    return prev
  }

  /**
   * 用完整节点快照覆盖（用于精确 Undo/Redo）
   */
  restoreNodeRecord(record: FlatNodeRecord) {
    const nodeRef = this.nodeRefs.get(record.id)
    if (!nodeRef) return
    nodeRef.value = clonePlain(record)
    triggerRef(nodeRef)
    this.bumpStructure()
  }

  private bumpStructure() {
    this.structureVersion.value += 1
  }
}

const MAX_HISTORY = 100
const DEFAULT_MERGE_WINDOW = 600

/**
 * 撤销/重做栈管理器
 */
export class CommandHistory {
  private undoStack: HistoryRecord[] = []
  private redoStack: HistoryRecord[] = []

  readonly version = shallowRef(0)

  get canUndo(): boolean {
    this.version.value
    return this.undoStack.length > 0
  }

  get canRedo(): boolean {
    this.version.value
    return this.redoStack.length > 0
  }

  get undoDepth(): number {
    this.version.value
    return this.undoStack.length
  }

  get redoDepth(): number {
    this.version.value
    return this.redoStack.length
  }

  get lastUndoLabel(): string | undefined {
    this.version.value
    return this.undoStack[this.undoStack.length - 1]?.label
  }

  get lastRedoLabel(): string | undefined {
    this.version.value
    return this.redoStack[this.redoStack.length - 1]?.label
  }

  push(
    record: Omit<HistoryRecord, 'timestamp'>,
    options: { mergeKey?: string; mergeWindow?: number } = {}
  ) {
    const now = Date.now()
    const mergeKey = options.mergeKey ?? record.mergeKey
    const mergeWindow = options.mergeWindow ?? DEFAULT_MERGE_WINDOW
    const top = this.undoStack[this.undoStack.length - 1]

    if (
      mergeKey &&
      top?.mergeKey === mergeKey &&
      now - top.timestamp < mergeWindow
    ) {
      top.redo = record.redo
      top.label = record.label
      top.timestamp = now
    } else {
      this.undoStack.push({
        ...record,
        mergeKey,
        timestamp: now,
      })
      if (this.undoStack.length > MAX_HISTORY) {
        this.undoStack.shift()
      }
    }
    this.redoStack = []
    this.version.value += 1
  }

  undo(): boolean {
    const record = this.undoStack.pop()
    if (!record) return false
    record.undo()
    this.redoStack.push(record)
    this.version.value += 1
    return true
  }

  redo(): boolean {
    const record = this.redoStack.pop()
    if (!record) return false
    record.redo()
    this.undoStack.push(record)
    this.version.value += 1
    return true
  }

  clear() {
    this.undoStack = []
    this.redoStack = []
    this.version.value += 1
  }
}
