import { computed, reactive, shallowRef } from 'vue'
import type { ComputedRef, ShallowRef } from 'vue'
import { resolveSafeExternalUrl } from '@/utils'
import { isFunc } from '@/utils/is'

import {
  cloneComponentTree,
  cloneComponentTrees,
  clonePlain,
  CommandHistory,
  createDefaultApplication,
  createNodeId,
  PageDocumentStore,
  ROOT_ID,
  SCHEMA_VERSION,
  validateAndMigrateSchema,
  clearDraft,
  deletePublished,
  listPublished,
  loadDraft,
  loadDraftSavedAt,
  promotePublished,
  publishApp,
  saveDraft,
  setCurrentVersion as persistCurrentVersion,
  componentRegistry,
  createRuntime,
  restoreSchemaMaterials,
} from '../core'
import type {
  NodePatch,
  RuntimeApi,
  AiApplyMode,
  LowCodeAiPlan,
  ActionSchema,
  ApplicationSchema,
  AppSchema,
  ComponentSchema,
  DataSourceSchema,
  EventFlowNode,
  FlatNodeRecord,
  MemberSchema,
  PageSchema,
  PermissionSchema,
  PublishEnv,
  QuerySchema,
  StyleSchema,
  ThemeSchema,
  VariableSchema,
  WorkflowSchema,
} from '../core'
import { DEVICE_PRESETS } from '../types'
import type { DesignerDevice } from '../types'

const DEFAULT_APP_ID = 'low-code-demo'
const MIN_DEVICE_SIZE = 240
const MAX_DEVICE_SIZE = 4000

export interface AddNodeOptions {
  parentId?: string
  index?: number
  select?: boolean
}

export interface PublishedVersion {
  id: string
  version: string
  env: PublishEnv
  time: number
  note?: string
  current?: boolean
  snapshotSchema: ApplicationSchema
}

export interface PageMetaItem {
  id: string
  name: string
  path: string
  description?: string
  onLoad?: EventFlowNode[]
  customCss?: string
}

export interface DesignerApi {
  // 文档与状态
  app: ShallowRef<AppSchema>
  pagesMeta: ShallowRef<PageMetaItem[]>
  activePageId: ShallowRef<string>
  activePageMeta: ComputedRef<PageMetaItem>
  activeDoc: ComputedRef<PageDocumentStore>
  dataSources: ShallowRef<DataSourceSchema[]>
  queries: ShallowRef<QuerySchema[]>
  actions: ShallowRef<ActionSchema[]>
  workflows: ShallowRef<WorkflowSchema[]>
  variables: ShallowRef<VariableSchema[]>
  theme: ShallowRef<ThemeSchema>
  permissions: ShallowRef<PermissionSchema>
  members: ShallowRef<MemberSchema[]>
  /**
   * 完整应用 Schema（按需派生，用于 Runtime、导出与预览）
   */
  schemaSnapshot: ComputedRef<ApplicationSchema>
  exportSchema: () => ApplicationSchema
  importSchema: (raw: unknown) => { ok: boolean; errors: string[] }

  // 节点 DOM 注册表（O(1) 定位，彻底消除 querySelector 扫描）
  registerNodeElement: (id: string, el: HTMLElement | null) => void
  getNodeElement: (id: string) => HTMLElement | undefined
  overlayRevision: ShallowRef<number>
  bumpOverlay: () => void

  // 选区与悬浮
  selectedIds: ShallowRef<string[]>
  selectedNodes: ComputedRef<FlatNodeRecord[]>
  primarySelectedId: ComputedRef<string | undefined>
  primarySelectedNode: ComputedRef<FlatNodeRecord | undefined>
  hoveredId: ShallowRef<string | undefined>
  select: (id: string, additive?: boolean) => void
  selectMany: (ids: string[]) => void
  toggleSelect: (id: string) => void
  clearSelection: () => void
  isSelected: (id: string) => boolean

  // 撤销/重做
  history: CommandHistory
  canUndo: ComputedRef<boolean>
  canRedo: ComputedRef<boolean>
  undo: () => void
  redo: () => void

  // 设备与预览
  runtime: RuntimeApi
  previewDevice: ShallowRef<DesignerDevice>
  deviceSize: ComputedRef<{ width: number; height: number }>
  customDeviceSize: { width: number; height: number }
  previewUser: Record<string, unknown>
  setDevice: (device: DesignerDevice) => void
  setDeviceSize: (size: { width?: number; height?: number }) => void
  rotateDevice: () => void

  // 节点 CRUD
  createNode: (type: string) => ComponentSchema | undefined
  addNode: (
    type: string,
    options?: AddNodeOptions
  ) => ComponentSchema | undefined
  removeNodes: (ids: string[]) => void
  removeSelected: () => void
  duplicateNodes: (ids: string[]) => void
  duplicateSelected: () => void
  moveNode: (id: string, parentId: string, index: number) => void
  moveNodes: (ids: string[], parentId: string, index: number) => void
  reorderNode: (id: string, direction: 'up' | 'down') => void
  bringToFront: (id: string) => void
  sendToBack: (id: string) => void
  moveOut: (id: string) => void
  moveIn: (id: string) => void
  wrapInContainer: (ids: string[], containerType: string) => void

  // 节点更新
  updateNode: (
    id: string,
    patch: NodePatch,
    options?: { label?: string; mergeKey?: string }
  ) => void
  updateNodes: (ids: string[], patch: NodePatch, label?: string) => void
  updateStyle: (id: string, style: Partial<StyleSchema>) => void
  setBinding: (id: string, prop: string, expression: string | undefined) => void
  setEvents: (id: string, events: ComponentSchema['events']) => void
  toggleLock: (id: string) => void
  toggleHidden: (id: string) => void
  renameNode: (id: string, name: string) => void

  // 剪贴板
  clipboardSize: ComputedRef<number>
  copySelection: () => void
  pasteClipboard: (targetId?: string) => void

  // 分区更新（带可逆历史）
  updateApp: (patch: Partial<AppSchema>) => void
  updateTheme: (patch: Partial<ThemeSchema>) => void
  updatePageMeta: (
    pageId: string,
    patch: Partial<Omit<PageMetaItem, 'id'>>
  ) => void
  addPage: (name: string, path: string) => void
  duplicatePage: (id: string) => void
  removePage: (id: string) => void
  setActivePage: (id: string) => void
  updateDataSources: (
    next: DataSourceSchema[],
    label?: string,
    mergeKey?: string
  ) => void
  updateQueries: (
    next: QuerySchema[],
    label?: string,
    mergeKey?: string
  ) => void
  updateActions: (
    next: ActionSchema[],
    label?: string,
    mergeKey?: string
  ) => void
  updateWorkflows: (
    next: WorkflowSchema[],
    label?: string,
    mergeKey?: string
  ) => void
  updateVariables: (
    next: VariableSchema[],
    label?: string,
    mergeKey?: string
  ) => void
  updatePermissions: (
    next: PermissionSchema,
    label?: string,
    mergeKey?: string
  ) => void
  updateMembers: (
    next: MemberSchema[],
    label?: string,
    mergeKey?: string
  ) => void

  // AI 生成应用
  applyAiPlan: (plan: LowCodeAiPlan, mode: AiApplyMode) => boolean

  // 持久化与版本发布
  dirty: ShallowRef<boolean>
  lastSavedAt: ShallowRef<number | undefined>
  versions: ShallowRef<PublishedVersion[]>
  currentVersion: ComputedRef<PublishedVersion | undefined>
  envActiveVersions: ComputedRef<
    Record<PublishEnv, PublishedVersion | undefined>
  >
  markDirty: () => void
  saveDraftNow: () => boolean
  publish: (options: {
    version: string
    env?: PublishEnv
    note?: string
    setCurrent?: boolean
  }) => PublishedVersion
  promoteVersion: (
    sourceId: string,
    targetEnv: PublishEnv
  ) => PublishedVersion | undefined
  setCurrentVersion: (id: string) => void
  deleteVersion: (id: string) => void
  restoreVersion: (snapshot: ApplicationSchema) => void
  resetApplication: () => void
  refreshVersions: () => void
}

function clampDeviceSize(value: number) {
  if (!Number.isFinite(value)) return MIN_DEVICE_SIZE
  return Math.min(MAX_DEVICE_SIZE, Math.max(MIN_DEVICE_SIZE, Math.round(value)))
}

/**
 * 设计器核心状态协调器：
 * 以 PageDocumentStore（归一化 O(1) 节点表）+ CommandHistory（可逆命令栈）为核心，
 * 避免全树深层 reactive 代理与每次编辑的整树重建。
 */
export function useDesigner(): DesignerApi {
  const stored = loadDraft(DEFAULT_APP_ID)
  const initial = stored?.pages?.length ? stored : createDefaultApplication()
  restoreSchemaMaterials(initial.materials)

  const app = shallowRef<AppSchema>(clonePlain(initial.app))
  const pagesMeta = shallowRef<PageMetaItem[]>(
    initial.pages.map((p) => ({
      id: p.id,
      name: p.name,
      path: p.path,
      description: p.description,
      onLoad: p.onLoad ? clonePlain(p.onLoad) : undefined,
      customCss: p.customCss,
    }))
  )
  const pageDocs = new Map<string, PageDocumentStore>()
  for (const page of initial.pages) {
    pageDocs.set(page.id, new PageDocumentStore(page.components))
  }

  const dataSources = shallowRef<DataSourceSchema[]>(
    clonePlain(initial.dataSources)
  )
  const queries = shallowRef<QuerySchema[]>(clonePlain(initial.queries))
  const actions = shallowRef<ActionSchema[]>(clonePlain(initial.actions))
  const workflows = shallowRef<WorkflowSchema[]>(clonePlain(initial.workflows))
  const variables = shallowRef<VariableSchema[]>(clonePlain(initial.variables))
  const theme = shallowRef<ThemeSchema>(
    clonePlain(
      initial.theme ?? {
        primaryColor: '#1677ff',
        borderRadius: 8,
        mode: 'light',
      }
    )
  )
  const permissions = shallowRef<PermissionSchema>(
    clonePlain(initial.permissions ?? { roles: [], pages: {} })
  )
  const members = shallowRef<MemberSchema[]>(
    clonePlain(
      initial.members ?? [
        {
          id: 'member-owner',
          name: '系统管理员',
          email: 'admin@wuhu-admin.dev',
          role: 'owner',
          joinedAt: Date.now() - 86400_000 * 7,
        },
        {
          id: 'member-dev',
          name: '前端开发者',
          email: 'dev@wuhu-admin.dev',
          role: 'developer',
          joinedAt: Date.now() - 86400_000 * 2,
        },
      ]
    )
  )

  const activePageId = shallowRef<string>(initial.pages[0]?.id ?? '')
  const selectedIds = shallowRef<string[]>([])
  const hoveredId = shallowRef<string | undefined>(undefined)
  const previewDevice = shallowRef<DesignerDevice>('pc')
  const customDeviceSize = reactive({ width: 1280, height: 800 })
  const previewUser = reactive<Record<string, unknown>>({
    id: 'preview-user',
    name: '预览用户',
    role: 'admin',
  })

  const dirty = shallowRef(false)
  const lastSavedAt = shallowRef<number | undefined>(
    loadDraftSavedAt(app.value.id)
  )
  const clipboard = shallowRef<ComponentSchema[]>([])
  const versions = shallowRef<PublishedVersion[]>([])
  const overlayRevision = shallowRef(0)

  const nodeElements = new Map<string, HTMLElement>()
  const history = new CommandHistory()

  function registerNodeElement(id: string, el: HTMLElement | null) {
    if (el) {
      nodeElements.set(id, el)
    } else {
      nodeElements.delete(id)
    }
  }

  function getNodeElement(id: string) {
    return nodeElements.get(id)
  }

  function bumpOverlay() {
    overlayRevision.value += 1
  }

  const activePageMeta = computed<PageMetaItem>(
    () =>
      pagesMeta.value.find((p) => p.id === activePageId.value) ??
      pagesMeta.value[0]
  )

  const activeDoc = computed<PageDocumentStore>(() => {
    const id = activePageMeta.value?.id
    let doc = pageDocs.get(id)
    if (!doc) {
      doc = new PageDocumentStore([])
      if (id) pageDocs.set(id, doc)
    }
    return doc
  })

  const deviceSize = computed(() => {
    if (previewDevice.value === 'custom') {
      return {
        width: customDeviceSize.width,
        height: customDeviceSize.height,
      }
    }
    const preset =
      DEVICE_PRESETS.find((item) => item.value === previewDevice.value) ??
      DEVICE_PRESETS[0]
    return { width: preset.width, height: preset.height }
  })

  function exportSchema(): ApplicationSchema {
    const pages: PageSchema[] = pagesMeta.value.map((meta) => ({
      id: meta.id,
      name: meta.name,
      path: meta.path,
      description: meta.description,
      onLoad: meta.onLoad?.length ? clonePlain(meta.onLoad) : undefined,
      customCss: meta.customCss || undefined,
      components: pageDocs.get(meta.id)?.toTree() ?? [],
    }))
    const remoteMaterials = componentRegistry.listRemoteMaterials()
    return {
      version: SCHEMA_VERSION,
      app: clonePlain(app.value),
      pages,
      dataSources: clonePlain(dataSources.value),
      queries: clonePlain(queries.value),
      actions: clonePlain(actions.value),
      workflows: clonePlain(workflows.value),
      variables: clonePlain(variables.value),
      theme: clonePlain(theme.value),
      permissions: clonePlain(permissions.value),
      members: members.value.length ? clonePlain(members.value) : undefined,
      materials: remoteMaterials.length ? remoteMaterials : undefined,
    }
  }

  const schemaSnapshot = computed<ApplicationSchema>(() => {
    // 仅订阅元数据与当前页结构变化，供 Runtime 与弹窗实时读取
    pagesMeta.value
    activeDoc.value.structureVersion.value
    return exportSchema()
  })

  const activePageSchema = computed<PageSchema>(() => ({
    id: activePageMeta.value.id,
    name: activePageMeta.value.name,
    path: activePageMeta.value.path,
    description: activePageMeta.value.description,
    onLoad: activePageMeta.value.onLoad,
    customCss: activePageMeta.value.customCss,
    components: activeDoc.value.toTree(),
  }))

  const runtime = createRuntime({
    schema: schemaSnapshot,
    page: activePageSchema,
    device: previewDevice,
    user: previewUser,
    onSwitchPage: (pageId) => {
      setActivePage(pageId)
    },
    navigate: (path, query) => {
      const safePath = resolveSafeExternalUrl(path)
      if (!safePath) return
      const search = query
        ? `?${new URLSearchParams(query as Record<string, string>).toString()}`
        : ''
      window.open(`${safePath}${search}`, '_blank', 'noopener,noreferrer')
    },
  })

  const selectedNodes = computed<FlatNodeRecord[]>(() => {
    const doc = activeDoc.value
    doc.structureVersion.value
    return selectedIds.value
      .map((id) => doc.getNodeRef(id)?.value)
      .filter((node): node is FlatNodeRecord => Boolean(node))
  })

  const primarySelectedId = computed(() =>
    selectedIds.value.length
      ? selectedIds.value[selectedIds.value.length - 1]
      : undefined
  )

  const primarySelectedNode = computed(() =>
    primarySelectedId.value
      ? activeDoc.value.getNodeRef(primarySelectedId.value)?.value
      : undefined
  )

  const canUndo = computed(() => history.canUndo)
  const canRedo = computed(() => history.canRedo)
  const clipboardSize = computed(() => clipboard.value.length)

  let saveTimer: number | undefined
  function markDirty() {
    dirty.value = true
    if (saveTimer) window.clearTimeout(saveTimer)
    saveTimer = window.setTimeout(() => {
      saveDraft(exportSchema())
      lastSavedAt.value = Date.now()
      dirty.value = false
      saveTimer = undefined
    }, 800)
  }

  function saveDraftNow(): boolean {
    if (saveTimer) {
      window.clearTimeout(saveTimer)
      saveTimer = undefined
    }
    const saved = saveDraft(exportSchema())
    if (saved) {
      lastSavedAt.value = Date.now()
      dirty.value = false
    }
    return saved
  }

  function undo() {
    if (!history.undo()) return
    selectedIds.value = selectedIds.value.filter((id) =>
      activeDoc.value.has(id)
    )
    bumpOverlay()
    markDirty()
  }

  function redo() {
    if (!history.redo()) return
    selectedIds.value = selectedIds.value.filter((id) =>
      activeDoc.value.has(id)
    )
    bumpOverlay()
    markDirty()
  }

  // ---------------- 设备尺寸 ----------------

  function setDevice(device: DesignerDevice) {
    if (device === 'custom') {
      const current = deviceSize.value
      customDeviceSize.width = current.width
      customDeviceSize.height = current.height
    }
    previewDevice.value = device
  }

  function setDeviceSize(size: { width?: number; height?: number }) {
    const current = deviceSize.value
    customDeviceSize.width = clampDeviceSize(size.width ?? current.width)
    customDeviceSize.height = clampDeviceSize(size.height ?? current.height)
    previewDevice.value = 'custom'
  }

  function rotateDevice() {
    const current = deviceSize.value
    customDeviceSize.width = current.height
    customDeviceSize.height = current.width
    previewDevice.value = 'custom'
  }

  // ---------------- 选区管理 ----------------

  function select(id: string, additive = false) {
    if (!activeDoc.value.has(id)) return
    if (additive) {
      if (selectedIds.value.includes(id)) {
        selectedIds.value = selectedIds.value.filter((item) => item !== id)
      } else {
        selectedIds.value = [...selectedIds.value, id]
      }
    } else {
      selectedIds.value = [id]
    }
  }

  function selectMany(ids: string[]) {
    const doc = activeDoc.value
    selectedIds.value = [...new Set(ids.filter((id) => doc.has(id)))]
  }

  function toggleSelect(id: string) {
    select(id, true)
  }

  function clearSelection() {
    selectedIds.value = []
  }

  function isSelected(id: string) {
    return selectedIds.value.includes(id)
  }

  // ---------------- 节点创建与结构操作 ----------------

  function createNode(type: string): ComponentSchema | undefined {
    const definition = componentRegistry.getDefinition(type)
    if (!definition) return undefined

    const props: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(definition.defaultProps)) {
      props[key] = clonePlain(value)
    }
    for (const field of definition.props) {
      if (field.defaultValue !== undefined && props[field.key] === undefined) {
        props[field.key] = clonePlain(field.defaultValue)
      }
    }

    const node: ComponentSchema = {
      id: createNodeId(type),
      type,
      props: Object.keys(props).length ? props : undefined,
      style: definition.defaultStyle
        ? clonePlain(definition.defaultStyle)
        : undefined,
      meta: definition.version
        ? { materialVersion: definition.version }
        : undefined,
    }

    if (definition.defaultChildren) {
      const children = isFunc(definition.defaultChildren)
        ? definition.defaultChildren()
        : definition.defaultChildren
      node.children = children.map((child) => cloneComponentTree(child))
    }
    return node
  }

  function canAcceptChild(parentId: string, childType: string): boolean {
    if (parentId === ROOT_ID) return true
    const parent = activeDoc.value.getNode(parentId)
    if (!parent) return false
    const def = componentRegistry.getDefinition(parent.type)
    if (!def?.acceptsChildren) return false
    if (
      def.allowedChildren?.length &&
      !def.allowedChildren.includes(childType)
    ) {
      return false
    }
    return true
  }

  function resolveParentId(type: string, explicitParentId?: string): string {
    if (explicitParentId && canAcceptChild(explicitParentId, type)) {
      return explicitParentId
    }
    const primary = primarySelectedNode.value
    if (primary && canAcceptChild(primary.id, type)) {
      return primary.id
    }
    // 优先挂入页面第一个根容器（如页面根容器 Flex），体验更自然
    const rootIds = activeDoc.value.getChildIds(ROOT_ID)
    if (
      !explicitParentId &&
      rootIds.length === 1 &&
      canAcceptChild(rootIds[0], type)
    ) {
      return rootIds[0]
    }
    return ROOT_ID
  }

  function addNode(
    type: string,
    options: AddNodeOptions = {}
  ): ComponentSchema | undefined {
    const node = createNode(type)
    if (!node) return undefined

    const doc = activeDoc.value
    const parentId = resolveParentId(type, options.parentId)
    const snapshot = clonePlain(node)
    const insertIndex =
      options.index !== undefined
        ? options.index
        : doc.getChildIds(parentId).length

    doc.insertTree(snapshot, parentId, insertIndex)
    history.push({
      label: `添加 ${componentRegistry.getDefinition(type)?.title ?? type}`,
      undo: () => {
        doc.removeSubtree(snapshot.id)
      },
      redo: () => {
        doc.insertTree(clonePlain(snapshot), parentId, insertIndex)
      },
    })
    if (options.select !== false) selectMany([snapshot.id])
    bumpOverlay()
    markDirty()
    return snapshot
  }

  function removeNodes(ids: string[]) {
    const doc = activeDoc.value
    // 过滤已被祖先覆盖的子节点，避免重复删除
    const topIds = ids.filter(
      (id) =>
        doc.has(id) &&
        !ids.some((other) => other !== id && doc.contains(other, id))
    )
    if (!topIds.length) return

    const removedList: Array<{
      tree: ComponentSchema
      parentId: string
      index: number
    }> = []
    for (const id of topIds) {
      const removed = doc.removeSubtree(id)
      if (removed) removedList.push(removed)
    }
    if (!removedList.length) return

    history.push({
      label:
        removedList.length > 1
          ? `删除 ${removedList.length} 个组件`
          : '删除组件',
      undo: () => {
        // 逆序恢复以保证索引一致
        for (const item of removedList.toReversed()) {
          doc.insertTree(clonePlain(item.tree), item.parentId, item.index)
        }
      },
      redo: () => {
        for (const item of removedList) {
          doc.removeSubtree(item.tree.id)
        }
      },
    })
    selectedIds.value = selectedIds.value.filter((id) => doc.has(id))
    if (hoveredId.value && !doc.has(hoveredId.value)) {
      hoveredId.value = undefined
    }
    bumpOverlay()
    markDirty()
  }

  function removeSelected() {
    removeNodes(selectedIds.value)
  }

  function duplicateNodes(ids: string[]) {
    const doc = activeDoc.value
    const insertions: Array<{
      tree: ComponentSchema
      parentId: string
      index: number
    }> = []

    for (const id of ids) {
      const subtree = doc.toSubtree(id)
      if (!subtree) continue
      const parentId = doc.getParentId(id)
      const index = doc.indexOf(id) + 1
      const clone = cloneComponentTree(subtree)
      doc.insertTree(clone, parentId, index)
      insertions.push({ tree: clonePlain(clone), parentId, index })
    }
    if (!insertions.length) return

    history.push({
      label: '复制组件',
      undo: () => {
        for (const item of insertions.toReversed()) {
          doc.removeSubtree(item.tree.id)
        }
      },
      redo: () => {
        for (const item of insertions) {
          doc.insertTree(clonePlain(item.tree), item.parentId, item.index)
        }
      },
    })
    selectMany(insertions.map((item) => item.tree.id))
    bumpOverlay()
    markDirty()
  }

  function duplicateSelected() {
    duplicateNodes(selectedIds.value)
  }

  function moveNode(id: string, parentId: string, index: number) {
    moveNodes([id], parentId, index)
  }

  function moveNodes(
    ids: string[],
    targetParentId: string,
    targetIndex: number
  ) {
    const doc = activeDoc.value
    const valid = ids.filter(
      (id) =>
        doc.has(id) &&
        id !== targetParentId &&
        !doc.contains(id, targetParentId)
    )
    if (!valid.length) return

    const beforeStates = valid.map((id) => ({
      id,
      parentId: doc.getParentId(id),
      index: doc.indexOf(id),
    }))

    let movedAny = false
    valid.forEach((id, offset) => {
      if (doc.moveNode(id, targetParentId, targetIndex + offset)) {
        movedAny = true
      }
    })
    if (!movedAny) return

    const afterStates = valid.map((id) => ({
      id,
      parentId: doc.getParentId(id),
      index: doc.indexOf(id),
    }))

    history.push({
      label: '移动组件',
      undo: () => {
        for (const item of beforeStates.toReversed()) {
          doc.moveNode(item.id, item.parentId, item.index)
        }
      },
      redo: () => {
        for (const item of afterStates) {
          doc.moveNode(item.id, item.parentId, item.index)
        }
      },
    })
    bumpOverlay()
    markDirty()
  }

  function reorderNode(id: string, direction: 'up' | 'down') {
    const doc = activeDoc.value
    const parentId = doc.getParentId(id)
    const curIndex = doc.indexOf(id)
    const siblings = doc.getChildIds(parentId)
    const target = direction === 'up' ? curIndex - 1 : curIndex + 2
    if (direction === 'up' && curIndex <= 0) return
    if (direction === 'down' && curIndex >= siblings.length - 1) return
    moveNode(id, parentId, target)
  }

  function bringToFront(id: string) {
    const doc = activeDoc.value
    const parentId = doc.getParentId(id)
    moveNode(id, parentId, doc.getChildIds(parentId).length)
  }

  function sendToBack(id: string) {
    const doc = activeDoc.value
    moveNode(id, doc.getParentId(id), 0)
  }

  function moveOut(id: string) {
    const doc = activeDoc.value
    const parentId = doc.getParentId(id)
    if (parentId === ROOT_ID) return
    const grandParentId = doc.getParentId(parentId)
    moveNode(id, grandParentId, doc.indexOf(parentId) + 1)
  }

  function moveIn(id: string) {
    const doc = activeDoc.value
    const parentId = doc.getParentId(id)
    const siblings = doc.getChildIds(parentId)
    const idx = doc.indexOf(id)
    const node = doc.getNode(id)
    if (!node) return
    for (let i = idx - 1; i >= 0; i -= 1) {
      const candidateId = siblings[i]
      if (canAcceptChild(candidateId, node.type)) {
        moveNode(id, candidateId, doc.getChildIds(candidateId).length)
        return
      }
    }
  }

  function wrapInContainer(ids: string[], containerType: string) {
    const doc = activeDoc.value
    const roots = ids.filter(
      (id) =>
        doc.has(id) &&
        !ids.some((other) => other !== id && doc.contains(other, id))
    )
    const first = roots[0]
    if (!first) return

    const wrapper = createNode(containerType)
    if (!wrapper) return

    const parentId = doc.getParentId(first)
    const position = doc.indexOf(first)
    const prevLocations = roots.map((id) => ({
      id,
      parentId: doc.getParentId(id),
      index: doc.indexOf(id),
    }))

    const wrapperSnap = clonePlain(wrapper)
    doc.insertTree(wrapperSnap, parentId, position)
    roots.forEach((id, offset) => {
      doc.moveNode(id, wrapperSnap.id, offset)
    })

    history.push({
      label: '包裹进容器',
      undo: () => {
        for (const loc of prevLocations.toReversed()) {
          doc.moveNode(loc.id, loc.parentId, loc.index)
        }
        doc.removeSubtree(wrapperSnap.id)
      },
      redo: () => {
        doc.insertTree(clonePlain(wrapperSnap), parentId, position)
        roots.forEach((id, offset) => {
          doc.moveNode(id, wrapperSnap.id, offset)
        })
      },
    })
    selectMany([wrapperSnap.id])
    bumpOverlay()
    markDirty()
  }

  // ---------------- 细粒度节点属性更新 ----------------

  function updateNode(
    id: string,
    patch: NodePatch,
    options: { label?: string; mergeKey?: string } = {}
  ) {
    const doc = activeDoc.value
    const prev = doc.patchNode(id, patch)
    if (!prev) return
    const next = doc.getNode(id)
    if (!next) return

    const prevSnap = clonePlain(prev)
    const nextSnap = clonePlain(next)
    history.push(
      {
        label: options.label ?? '更新属性',
        undo: () => doc.restoreNodeRecord(prevSnap),
        redo: () => doc.restoreNodeRecord(nextSnap),
      },
      { mergeKey: options.mergeKey }
    )
    if (patch.style || patch.meta) bumpOverlay()
    markDirty()
  }

  function updateNodes(ids: string[], patch: NodePatch, label = '批量更新') {
    const doc = activeDoc.value
    const pairs: Array<{ prev: FlatNodeRecord; next: FlatNodeRecord }> = []
    for (const id of ids) {
      const prev = doc.patchNode(id, patch)
      const next = doc.getNode(id)
      if (prev && next) {
        pairs.push({ prev: clonePlain(prev), next: clonePlain(next) })
      }
    }
    if (!pairs.length) return

    history.push({
      label,
      undo: () => {
        for (const pair of pairs.toReversed()) doc.restoreNodeRecord(pair.prev)
      },
      redo: () => {
        for (const pair of pairs) doc.restoreNodeRecord(pair.next)
      },
    })
    bumpOverlay()
    markDirty()
  }

  function updateStyle(id: string, style: Partial<StyleSchema>) {
    updateNode(id, { style }, { label: '修改样式', mergeKey: `style:${id}` })
  }

  function setBinding(
    id: string,
    prop: string,
    expression: string | undefined
  ) {
    updateNode(
      id,
      { bindings: { [prop]: expression } },
      {
        label: expression ? `绑定 ${prop}` : `解除 ${prop} 绑定`,
        mergeKey: `binding:${id}:${prop}`,
      }
    )
  }

  function setEvents(id: string, events: ComponentSchema['events']) {
    updateNode(id, { events }, { label: '更新事件' })
  }

  function toggleLock(id: string) {
    const node = activeDoc.value.getNode(id)
    if (!node) return
    const nextLocked = !node.meta?.locked
    updateNode(
      id,
      { meta: { locked: nextLocked || undefined } },
      { label: nextLocked ? '锁定组件' : '解锁组件' }
    )
  }

  function toggleHidden(id: string) {
    const node = activeDoc.value.getNode(id)
    if (!node) return
    const nextHidden = !node.meta?.hidden
    updateNode(
      id,
      { meta: { hidden: nextHidden || undefined } },
      { label: nextHidden ? '隐藏组件' : '显示组件' }
    )
  }

  function renameNode(id: string, name: string) {
    updateNode(id, { name }, { label: '重命名', mergeKey: `rename:${id}` })
  }

  // ---------------- 剪贴板 ----------------

  function copySelection() {
    const doc = activeDoc.value
    const roots = selectedIds.value.filter(
      (id) =>
        doc.has(id) &&
        !selectedIds.value.some(
          (other) => other !== id && doc.contains(other, id)
        )
    )
    clipboard.value = roots
      .map((id) => doc.toSubtree(id))
      .filter((item): item is ComponentSchema => Boolean(item))
  }

  function pasteClipboard(targetId?: string) {
    if (!clipboard.value.length) return
    const doc = activeDoc.value
    const target = targetId ? doc.getNode(targetId) : primarySelectedNode.value

    let parentId = ROOT_ID
    let position = doc.getChildIds(ROOT_ID).length
    if (target) {
      const def = componentRegistry.getDefinition(target.type)
      if (def?.acceptsChildren) {
        parentId = target.id
        position = doc.getChildIds(target.id).length
      } else {
        parentId = doc.getParentId(target.id)
        position = doc.indexOf(target.id) + 1
      }
    }

    const clones = clipboard.value.map((tree) => cloneComponentTree(tree))
    clones.forEach((tree, offset) => {
      doc.insertTree(clonePlain(tree), parentId, position + offset)
    })

    history.push({
      label: '粘贴组件',
      undo: () => {
        for (const tree of clones.toReversed()) doc.removeSubtree(tree.id)
      },
      redo: () => {
        clones.forEach((tree, offset) => {
          doc.insertTree(clonePlain(tree), parentId, position + offset)
        })
      },
    })
    selectMany(clones.map((item) => item.id))
    bumpOverlay()
    markDirty()
  }

  // ---------------- 应用级分区更新（浅拷贝 + 可逆历史） ----------------

  function pushSectionEdit<T>(
    refBox: ShallowRef<T>,
    next: T,
    label: string,
    mergeKey?: string
  ) {
    const prevSnap = clonePlain(refBox.value)
    const nextSnap = clonePlain(next)
    refBox.value = nextSnap
    history.push(
      {
        label,
        undo: () => {
          refBox.value = clonePlain(prevSnap)
        },
        redo: () => {
          refBox.value = clonePlain(nextSnap)
        },
      },
      { mergeKey }
    )
    markDirty()
  }

  function updateApp(patch: Partial<AppSchema>) {
    pushSectionEdit(
      app,
      { ...app.value, ...patch },
      '修改应用信息',
      `app:${Object.keys(patch).join(',')}`
    )
  }

  function updateTheme(patch: Partial<ThemeSchema>) {
    pushSectionEdit(
      theme,
      { ...theme.value, ...patch },
      '修改主题',
      `theme:${Object.keys(patch).join(',')}`
    )
  }

  function updatePageMeta(
    pageId: string,
    patch: Partial<Omit<PageMetaItem, 'id'>>
  ) {
    const next = pagesMeta.value.map((page) =>
      page.id === pageId ? { ...page, ...patch } : page
    )
    pushSectionEdit(pagesMeta, next, '修改页面信息', `page-meta:${pageId}`)
  }

  function addPage(name: string, path: string) {
    const newPage: PageMetaItem = {
      id: createNodeId('page'),
      name,
      path,
    }
    const prevMeta = clonePlain(pagesMeta.value)
    const nextMeta = [...prevMeta, newPage]
    pageDocs.set(newPage.id, new PageDocumentStore([]))
    pagesMeta.value = nextMeta
    activePageId.value = newPage.id
    clearSelection()

    history.push({
      label: `新增页面 ${name}`,
      undo: () => {
        pagesMeta.value = clonePlain(prevMeta)
        if (activePageId.value === newPage.id) {
          activePageId.value = pagesMeta.value[0]?.id ?? ''
          clearSelection()
        }
      },
      redo: () => {
        if (!pageDocs.has(newPage.id)) {
          pageDocs.set(newPage.id, new PageDocumentStore([]))
        }
        pagesMeta.value = clonePlain(nextMeta)
        activePageId.value = newPage.id
        clearSelection()
      },
    })
    markDirty()
  }

  function duplicatePage(id: string) {
    const source = pagesMeta.value.find((p) => p.id === id)
    if (!source) return
    const newId = createNodeId('page')
    const clonedSource = clonePlain(source)
    const sourceTree = cloneComponentTrees(pageDocs.get(id)?.toTree() ?? [], {
      extraFlows: [clonedSource.onLoad],
    })
    const rawBase = source.path.trim().replace(/\/+$/, '')
    const basePath = rawBase
      ? rawBase.startsWith('/')
        ? rawBase
        : `/${rawBase}`
      : '/page'
    const existingPaths = new Set(pagesMeta.value.map((p) => p.path))
    let nextPath = `${basePath}-copy`
    let suffix = 2
    while (existingPaths.has(nextPath)) {
      nextPath = `${basePath}-copy-${suffix}`
      suffix += 1
    }
    const newPage: PageMetaItem = {
      ...clonedSource,
      id: newId,
      name: `${source.name} 副本`,
      path: nextPath,
    }
    const prevMeta = clonePlain(pagesMeta.value)
    const nextMeta = [...prevMeta, newPage]
    pageDocs.set(newId, new PageDocumentStore(sourceTree))
    pagesMeta.value = nextMeta
    activePageId.value = newId
    clearSelection()

    history.push({
      label: `复制页面 ${source.name}`,
      undo: () => {
        pagesMeta.value = clonePlain(prevMeta)
        if (activePageId.value === newId) {
          activePageId.value = pagesMeta.value[0]?.id ?? ''
          clearSelection()
        }
      },
      redo: () => {
        if (!pageDocs.has(newId)) {
          pageDocs.set(newId, new PageDocumentStore(clonePlain(sourceTree)))
        }
        pagesMeta.value = clonePlain(nextMeta)
        activePageId.value = newId
        clearSelection()
      },
    })
    markDirty()
  }

  function removePage(id: string) {
    if (pagesMeta.value.length <= 1) return
    const prevMeta = clonePlain(pagesMeta.value)
    const removedTree = pageDocs.get(id)?.toTree() ?? []
    const nextMeta = prevMeta.filter((p) => p.id !== id)
    pagesMeta.value = nextMeta
    if (activePageId.value === id) {
      activePageId.value = nextMeta[0]?.id ?? ''
      clearSelection()
    }

    history.push({
      label: '删除页面',
      undo: () => {
        pageDocs.set(id, new PageDocumentStore(clonePlain(removedTree)))
        pagesMeta.value = clonePlain(prevMeta)
      },
      redo: () => {
        pagesMeta.value = clonePlain(nextMeta)
        if (activePageId.value === id) {
          activePageId.value = nextMeta[0]?.id ?? ''
          clearSelection()
        }
      },
    })
    markDirty()
  }

  function setActivePage(id: string) {
    if (!pagesMeta.value.some((p) => p.id === id)) return
    activePageId.value = id
    clearSelection()
    hoveredId.value = undefined
    bumpOverlay()
  }

  function updateDataSources(
    next: DataSourceSchema[],
    label = '修改数据源',
    mergeKey?: string
  ) {
    pushSectionEdit(dataSources, next, label, mergeKey)
  }

  function updateQueries(
    next: QuerySchema[],
    label = '修改查询',
    mergeKey?: string
  ) {
    pushSectionEdit(queries, next, label, mergeKey)
  }

  function updateActions(
    next: ActionSchema[],
    label = '修改动作',
    mergeKey?: string
  ) {
    pushSectionEdit(actions, next, label, mergeKey)
  }

  function updateWorkflows(
    next: WorkflowSchema[],
    label = '修改工作流',
    mergeKey?: string
  ) {
    pushSectionEdit(workflows, next, label, mergeKey)
  }

  function updateVariables(
    next: VariableSchema[],
    label = '修改变量',
    mergeKey?: string
  ) {
    pushSectionEdit(variables, next, label, mergeKey)
  }

  function updatePermissions(
    next: PermissionSchema,
    label = '修改权限',
    mergeKey?: string
  ) {
    pushSectionEdit(permissions, next, label, mergeKey)
  }

  function updateMembers(
    next: MemberSchema[],
    label = '修改协作成员',
    mergeKey?: string
  ) {
    pushSectionEdit(members, next, label, mergeKey)
  }

  // ---------------- AI 方案应用（支持替换整页 / 追加到容器，全量可撤销） ----------------

  function applyAiPlan(plan: LowCodeAiPlan, mode: AiApplyMode): boolean {
    if (!plan.components.length) return false
    const doc = activeDoc.value
    const freshTrees = plan.components.map((tree) => cloneComponentTree(tree))

    const prevTree = doc.toTree()
    const prevDs = clonePlain(dataSources.value)
    const prevQueries = clonePlain(queries.value)
    const prevVars = clonePlain(variables.value)
    const prevActions = clonePlain(actions.value)

    const nextDs = plan.dataSources?.length
      ? [
          ...prevDs.filter(
            (d) => !plan.dataSources!.some((item) => item.id === d.id)
          ),
          ...clonePlain(plan.dataSources),
        ]
      : prevDs
    const nextQueries = plan.queries?.length
      ? [
          ...prevQueries.filter(
            (q) => !plan.queries!.some((item) => item.id === q.id)
          ),
          ...clonePlain(plan.queries),
        ]
      : prevQueries
    const nextVars = plan.variables?.length
      ? [
          ...prevVars.filter(
            (v) => !plan.variables!.some((item) => item.name === v.name)
          ),
          ...clonePlain(plan.variables),
        ]
      : prevVars
    const nextActions = plan.actions?.length
      ? [
          ...prevActions.filter(
            (a) => !plan.actions!.some((item) => item.id === a.id)
          ),
          ...clonePlain(plan.actions),
        ]
      : prevActions

    let appendParent = ROOT_ID
    let appendIndex = doc.getChildIds(ROOT_ID).length

    if (mode === 'append') {
      const selected = primarySelectedNode.value
      if (
        selected &&
        componentRegistry.getDefinition(selected.type)?.acceptsChildren
      ) {
        appendParent = selected.id
        appendIndex = doc.getChildIds(selected.id).length
      } else {
        const rootIds = doc.getChildIds(ROOT_ID)
        if (
          rootIds.length === 1 &&
          componentRegistry.getDefinition(doc.getNode(rootIds[0])?.type ?? '')
            ?.acceptsChildren
        ) {
          appendParent = rootIds[0]
          appendIndex = doc.getChildIds(appendParent).length
        }
      }
      freshTrees.forEach((tree, offset) => {
        doc.insertTree(clonePlain(tree), appendParent, appendIndex + offset)
      })
    } else {
      doc.replaceAll(clonePlain(freshTrees))
    }

    dataSources.value = nextDs
    queries.value = nextQueries
    variables.value = nextVars
    actions.value = nextActions

    const afterTree = doc.toTree()
    history.push({
      label:
        mode === 'append' ? `AI 追加：${plan.title}` : `AI 生成：${plan.title}`,
      undo: () => {
        doc.replaceAll(clonePlain(prevTree))
        dataSources.value = clonePlain(prevDs)
        queries.value = clonePlain(prevQueries)
        variables.value = clonePlain(prevVars)
        actions.value = clonePlain(prevActions)
      },
      redo: () => {
        doc.replaceAll(clonePlain(afterTree))
        dataSources.value = clonePlain(nextDs)
        queries.value = clonePlain(nextQueries)
        variables.value = clonePlain(nextVars)
        actions.value = clonePlain(nextActions)
      },
    })

    if (mode === 'append') {
      selectMany(freshTrees.map((t) => t.id))
    } else {
      clearSelection()
    }
    runtime.refreshAutoQueries()
    bumpOverlay()
    markDirty()
    return true
  }

  // ---------------- 导入 / 恢复 / 版本发布 ----------------

  function hydrateApplication(nextSchema: ApplicationSchema) {
    restoreSchemaMaterials(nextSchema.materials)
    app.value = clonePlain(nextSchema.app)
    pageDocs.clear()
    pagesMeta.value = nextSchema.pages.map((p) => {
      pageDocs.set(p.id, new PageDocumentStore(p.components))
      return {
        id: p.id,
        name: p.name,
        path: p.path,
        description: p.description,
        onLoad: p.onLoad ? clonePlain(p.onLoad) : undefined,
        customCss: p.customCss,
      }
    })
    dataSources.value = clonePlain(nextSchema.dataSources)
    queries.value = clonePlain(nextSchema.queries)
    actions.value = clonePlain(nextSchema.actions)
    workflows.value = clonePlain(nextSchema.workflows)
    variables.value = clonePlain(nextSchema.variables)
    theme.value = clonePlain(
      nextSchema.theme ?? {
        primaryColor: '#1677ff',
        borderRadius: 8,
        mode: 'light',
      }
    )
    permissions.value = clonePlain(
      nextSchema.permissions ?? { roles: [], pages: {} }
    )
    if (nextSchema.members) {
      members.value = clonePlain(nextSchema.members)
    }
    activePageId.value = nextSchema.pages[0]?.id ?? ''
    clearSelection()
    hoveredId.value = undefined
    history.clear()
    runtime.refreshAutoQueries()
    bumpOverlay()
  }

  function importSchema(raw: unknown): { ok: boolean; errors: string[] } {
    const result = validateAndMigrateSchema(raw)
    if (!result.valid || !result.schema) {
      return { ok: false, errors: result.errors }
    }
    hydrateApplication(result.schema)
    markDirty()
    return { ok: true, errors: [] }
  }

  function refreshVersions() {
    versions.value = listPublished(app.value.id).map((item) => ({
      id: item.id,
      version: item.version,
      env: item.env,
      time: item.time,
      note: item.note,
      current: item.current,
      snapshotSchema: item.schema,
    }))
  }

  const currentVersion = computed(
    () =>
      versions.value.find((item) => item.env === 'prd' && item.current) ??
      versions.value.find((item) => item.current) ??
      versions.value[0]
  )

  const envActiveVersions = computed<
    Record<PublishEnv, PublishedVersion | undefined>
  >(() => ({
    stg:
      versions.value.find((item) => item.env === 'stg' && item.current) ??
      versions.value.find((item) => item.env === 'stg'),
    pre:
      versions.value.find((item) => item.env === 'pre' && item.current) ??
      versions.value.find((item) => item.env === 'pre'),
    prd:
      versions.value.find((item) => item.env === 'prd' && item.current) ??
      versions.value.find((item) => item.env === 'prd'),
  }))

  function publish(options: {
    version: string
    env?: PublishEnv
    note?: string
    setCurrent?: boolean
  }): PublishedVersion {
    app.value = { ...app.value, version: options.version }
    const snapshot = publishApp(exportSchema(), options)
    saveDraftNow()
    refreshVersions()
    return {
      id: snapshot.id,
      version: snapshot.version,
      env: snapshot.env,
      time: snapshot.time,
      note: snapshot.note,
      current: snapshot.current,
      snapshotSchema: snapshot.schema,
    }
  }

  function promoteVersion(
    sourceId: string,
    targetEnv: PublishEnv
  ): PublishedVersion | undefined {
    const snapshot = promotePublished(app.value.id, sourceId, targetEnv)
    if (!snapshot) return undefined
    refreshVersions()
    return {
      id: snapshot.id,
      version: snapshot.version,
      env: snapshot.env,
      time: snapshot.time,
      note: snapshot.note,
      current: snapshot.current,
      snapshotSchema: snapshot.schema,
    }
  }

  function setCurrentVersion(id: string) {
    persistCurrentVersion(app.value.id, id)
    refreshVersions()
  }

  function deleteVersion(id: string) {
    deletePublished(app.value.id, id)
    refreshVersions()
  }

  function restoreVersion(snapshot: ApplicationSchema) {
    const result = validateAndMigrateSchema(snapshot)
    if (!result.valid || !result.schema) return
    hydrateApplication(result.schema)
    markDirty()
  }

  function resetApplication() {
    clearDraft(app.value.id)
    hydrateApplication(createDefaultApplication())
    dirty.value = false
    lastSavedAt.value = undefined
  }

  refreshVersions()

  return {
    app,
    pagesMeta,
    activePageId,
    activePageMeta,
    activeDoc,
    dataSources,
    queries,
    actions,
    workflows,
    variables,
    theme,
    permissions,
    members,
    schemaSnapshot,
    exportSchema,
    importSchema,
    registerNodeElement,
    getNodeElement,
    overlayRevision,
    bumpOverlay,
    selectedIds,
    selectedNodes,
    primarySelectedId,
    primarySelectedNode,
    hoveredId,
    select,
    selectMany,
    toggleSelect,
    clearSelection,
    isSelected,
    history,
    canUndo,
    canRedo,
    undo,
    redo,
    runtime,
    previewDevice,
    deviceSize,
    customDeviceSize,
    previewUser,
    setDevice,
    setDeviceSize,
    rotateDevice,
    createNode,
    addNode,
    removeNodes,
    removeSelected,
    duplicateNodes,
    duplicateSelected,
    moveNode,
    moveNodes,
    reorderNode,
    bringToFront,
    sendToBack,
    moveOut,
    moveIn,
    wrapInContainer,
    updateNode,
    updateNodes,
    updateStyle,
    setBinding,
    setEvents,
    toggleLock,
    toggleHidden,
    renameNode,
    clipboardSize,
    copySelection,
    pasteClipboard,
    updateApp,
    updateTheme,
    updatePageMeta,
    addPage,
    duplicatePage,
    removePage,
    setActivePage,
    updateDataSources,
    updateQueries,
    updateActions,
    updateWorkflows,
    updateVariables,
    updatePermissions,
    updateMembers,
    applyAiPlan,
    dirty,
    lastSavedAt,
    versions,
    currentVersion,
    envActiveVersions,
    markDirty,
    saveDraftNow,
    publish,
    promoteVersion,
    setCurrentVersion,
    deleteVersion,
    restoreVersion,
    resetApplication,
    refreshVersions,
  }
}
