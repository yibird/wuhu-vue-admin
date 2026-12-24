import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { cloneDeep } from 'es-toolkit/object/cloneDeep'
import type {
  ApprovalFormFieldType,
  ApprovalFormSchema,
  ApprovalWorkflowSchema,
  FormGridSpan,
  FormLayoutConfig,
  FormLinkageRule,
  FormNodeSchema,
} from '@/components/approval-designer'
import {
  createFormNodeId,
  getWidgetDefinition,
  PALETTE_GROUPS,
} from './registry'
import type { PaletteItem } from './registry'
import {
  canDropNodeInto,
  cloneNodeWithFreshIds,
  collectAllNodes,
  collectTopLevelDataNodes,
  createNodeFromPalette,
  extractApprovalFormFields,
  findNodeLocation,
  insertNodeInTree,
  normalizeFormSchema,
  removeNodeFromTree,
  updateNodeInTree,
  validateFormSchema,
} from './schema'

/**
 * 拖拽源描述
 */
export type FormDragSource =
  | { kind: 'palette'; item: PaletteItem }
  | { kind: 'node'; nodeId: string; type: ApprovalFormFieldType }

/**
 * 拖拽放置目标描述
 */
export interface FormDropTarget {
  /**
   * @desc 目标节点 ID（null 表示根画布尾部）
   */
  targetId: string | null
  /**
   * @desc 相对目标的放置位置
   */
  position: 'before' | 'after' | 'inside'
  /**
   * @desc 是否由画布空白区域兜底解析，用于提示当前落点来自画布而非具体节点
   *
   * @default false
   */
  viaRoot?: boolean
  /**
   * @desc 落点与拖拽源当前位置等价，松手不会产生位移
   *
   * 仍保留该落点而不是丢弃，避免拖到「无变化」区域时画布完全失去反馈，
   * 让使用者误判为放置区域不存在而继续拖拽
   *
   * @default false
   */
  noop?: boolean
}

/**
 * 画布预览设备尺寸
 */
export type DesignerViewport = 'desktop' | 'tablet' | 'mobile' | 'custom'

interface HistoryEntry {
  schema: ApprovalFormSchema
  selectedId: string | null
}

const MAX_HISTORY = 60
const COALESCE_MS = 420

export interface UseFormDesignerOptions {
  /**
   * @desc 读取当前审批流完整 Schema 的 getter
   */
  getWorkflowSchema: () => ApprovalWorkflowSchema
  /**
   * @desc 读取当前设计器是否处于激活可见状态的 getter（用于隔离全局快捷键）
   */
  isActive: () => boolean
  /**
   * @desc 将变更回写到审批流 Schema 的回调
   */
  onEmitWorkflowSchema: (next: ApprovalWorkflowSchema) => void
}

/**
 * 表单设计器核心状态与交互指令管理
 */
export function useFormDesigner(options: UseFormDesignerOptions) {
  const formSchema = shallowRef<ApprovalFormSchema>(
    normalizeFormSchema(options.getWorkflowSchema().formSchema)
  )
  const selectedId = shallowRef<string | null>(null)
  const viewport = shallowRef<DesignerViewport>('desktop')
  const zoom = shallowRef(1)

  const history = shallowRef<HistoryEntry[]>([])
  const future = shallowRef<HistoryEntry[]>([])
  const dragSource = shallowRef<FormDragSource | null>(null)
  const dropTarget = shallowRef<FormDropTarget | null>(null)
  const invalidDropContainerId = shallowRef<string | null>(null)
  const clipboardNode = shallowRef<FormNodeSchema | null>(null)
  const hasClipboardNode = computed(() => clipboardNode.value !== null)

  let lastEmittedRef: ApprovalFormSchema | null = null
  let lastCoalesceTime = 0
  let lastCoalesceKey = ''

  // 当外部加载新审批流或通过 Schema 弹窗导入时，同步更新内部 formSchema
  watch(
    () => options.getWorkflowSchema(),
    (incoming) => {
      if (incoming.formSchema === lastEmittedRef) {
        return
      }
      const resolved = normalizeFormSchema(incoming.formSchema)
      formSchema.value = resolved
      history.value = []
      future.value = []
      if (
        selectedId.value &&
        !findNodeLocation(resolved.fields, selectedId.value)
      ) {
        selectedId.value = null
      }
    }
  )

  const allNodes = computed(() => collectAllNodes(formSchema.value.fields))
  const dataNodes = computed(() =>
    collectTopLevelDataNodes(formSchema.value.fields)
  )

  const nodeMap = computed(() => {
    const map = new Map<string, FormNodeSchema>()
    for (const node of allNodes.value) {
      map.set(node.id, node)
    }
    return map
  })

  const selectedNode = computed(() =>
    selectedId.value ? (nodeMap.value.get(selectedId.value) ?? null) : null
  )

  const selectedLocation = computed(() =>
    selectedId.value
      ? findNodeLocation(formSchema.value.fields, selectedId.value)
      : null
  )

  const validationIssues = computed(() => validateFormSchema(formSchema.value))
  const errorIssues = computed(() =>
    validationIssues.value.filter((item) => item.level === 'error')
  )
  const errorNodeIds = computed(() => {
    const set = new Set<string>()
    for (const issue of errorIssues.value) {
      if (issue.nodeId) set.add(issue.nodeId)
    }
    return set
  })

  const canUndo = computed(() => history.value.length > 0)
  const canRedo = computed(() => future.value.length > 0)
  const undoCount = computed(() => history.value.length)
  const redoCount = computed(() => future.value.length)
  const zoomLabel = computed(() => `${Math.round(zoom.value * 100)}%`)

  function commitSchema(
    next: ApprovalFormSchema,
    opts: { recordHistory?: boolean; coalesceKey?: string } = {}
  ) {
    const { recordHistory = true, coalesceKey = '' } = opts
    if (recordHistory) {
      const now = Date.now()
      const shouldCoalesce =
        Boolean(coalesceKey) &&
        coalesceKey === lastCoalesceKey &&
        now - lastCoalesceTime < COALESCE_MS &&
        history.value.length > 0

      if (!shouldCoalesce) {
        history.value = [
          ...history.value.slice(-(MAX_HISTORY - 1)),
          {
            schema: cloneDeep(formSchema.value),
            selectedId: selectedId.value,
          },
        ]
      }
      lastCoalesceKey = coalesceKey
      lastCoalesceTime = now
      future.value = []
    }

    formSchema.value = next
    lastEmittedRef = next

    const base = options.getWorkflowSchema()
    options.onEmitWorkflowSchema({
      ...base,
      formSchema: next,
      formFields: extractApprovalFormFields(next),
    })
  }

  function selectNode(id: string | null) {
    selectedId.value = id
  }

  function addFromPalette(
    item: PaletteItem,
    targetParentId: string | null = null,
    insertIndex?: number
  ) {
    const parentLoc = targetParentId
      ? findNodeLocation(formSchema.value.fields, targetParentId)
      : null
    const parentNode = parentLoc?.node ?? null

    if (
      targetParentId &&
      !canDropNodeInto(formSchema.value.fields, item.type, null, targetParentId)
    ) {
      return false
    }

    const created = createNodeFromPalette(
      item,
      formSchema.value.fields,
      parentNode
    )
    const nextFields = insertNodeInTree(
      formSchema.value.fields,
      created,
      targetParentId,
      insertIndex
    )
    commitSchema({ ...formSchema.value, fields: nextFields })
    selectedId.value = created.id
    return true
  }

  /**
   * 点击组件面板快捷添加：始终插入到根画布（紧跟当前选中项或其所属顶层容器之后，未选中则追加到末尾），
   * 避免选中明细子表/分组及其内部字段时误将新组件嵌套塞入容器（向容器内添加统一通过拖拽或子表快捷添加列完成）
   */
  function quickAddFromPalette(item: PaletteItem) {
    let loc = selectedLocation.value
    while (loc?.parentId) {
      loc = findNodeLocation(formSchema.value.fields, loc.parentId)
    }
    if (loc) {
      return addFromPalette(item, null, loc.index + 1)
    }
    return addFromPalette(item, null)
  }

  function updateNode(
    nodeId: string,
    updater: (node: FormNodeSchema) => FormNodeSchema,
    coalesceKey = ''
  ) {
    const prevNode = nodeMap.value.get(nodeId)
    let nextFields = updateNodeInTree(formSchema.value.fields, nodeId, updater)
    const nextNode = findNodeLocation(nextFields, nodeId)?.node
    // 字段重命名时，同步更新联动条件与公式表达式中的引用，避免规则与计算失效
    let nextRules = formSchema.value.rules
    if (prevNode?.name && nextNode?.name && prevNode.name !== nextNode.name) {
      const oldName = prevNode.name
      const newName = nextNode.name
      if (nextRules?.length) {
        nextRules = nextRules.map((rule) => ({
          ...rule,
          when: {
            ...rule.when,
            conditions: rule.when.conditions.map((cond) =>
              cond.field === oldName ? { ...cond, field: newName } : cond
            ),
          },
        }))
      }
      const fieldRefPattern = new RegExp(`\\{\\s*${oldName}\\s*\\}`, 'g')
      const subformRefPattern = new RegExp(`\\b${oldName}(?=\\.|\\))`, 'g')
      const rewriteFormulas = (
        nodes: readonly FormNodeSchema[]
      ): FormNodeSchema[] =>
        nodes.map((item) => {
          let updated = item
          if (item.formula) {
            const rewritten = item.formula
              .replace(fieldRefPattern, `{${newName}}`)
              .replace(subformRefPattern, newName)
            if (rewritten !== item.formula) {
              updated = { ...updated, formula: rewritten }
            }
          }
          if (updated.children?.length) {
            const nextChildren = rewriteFormulas(updated.children)
            if (nextChildren.some((c, idx) => c !== updated.children?.[idx])) {
              updated = { ...updated, children: nextChildren }
            }
          }
          return updated
        })
      nextFields = rewriteFormulas(nextFields)
    }
    commitSchema(
      { ...formSchema.value, fields: nextFields, rules: nextRules },
      { coalesceKey: coalesceKey ? `${nodeId}:${coalesceKey}` : '' }
    )
  }

  /**
   * 一键将全表普通数据字段（含分组内字段）统一设置为指定列宽，跳过容器与纯展示组件
   */
  function applyUniformSpan(span: FormGridSpan) {
    const patchTree = (nodes: readonly FormNodeSchema[]): FormNodeSchema[] =>
      nodes.map((node) => {
        if (node.type === 'section') {
          return {
            ...node,
            children: node.children ? patchTree(node.children) : [],
          }
        }
        if (getWidgetDefinition(node.type).category !== 'field') {
          return node
        }
        return {
          ...node,
          layout: { ...node.layout, span },
        }
      })

    commitSchema({
      ...formSchema.value,
      fields: patchTree(formSchema.value.fields),
    })
  }

  function updateFormConfig(
    patch: Partial<FormLayoutConfig>,
    coalesceKey = ''
  ) {
    commitSchema(
      {
        ...formSchema.value,
        config: { ...formSchema.value.config, ...patch },
      },
      { coalesceKey: coalesceKey ? `config:${coalesceKey}` : '' }
    )
  }

  function removeNode(nodeId: string) {
    const location = findNodeLocation(formSchema.value.fields, nodeId)
    if (!location) return

    const { nodes: nextFields } = removeNodeFromTree(
      formSchema.value.fields,
      nodeId
    )
    // 清理引用已删除节点的联动动作
    const remainingIds = new Set(collectAllNodes(nextFields).map((n) => n.id))
    const nextRules = (formSchema.value.rules ?? [])
      .map((rule) => ({
        ...rule,
        actions: rule.actions.filter((action) =>
          remainingIds.has(action.targetId)
        ),
      }))
      .filter((rule) => rule.actions.length > 0)

    commitSchema({ ...formSchema.value, fields: nextFields, rules: nextRules })

    if (
      selectedId.value === nodeId ||
      (selectedId.value && !remainingIds.has(selectedId.value))
    ) {
      const siblings = location.parentId
        ? (findNodeLocation(nextFields, location.parentId)?.node.children ?? [])
        : nextFields
      const fallback =
        siblings[Math.min(location.index, siblings.length - 1)] ??
        (location.parentId
          ? findNodeLocation(nextFields, location.parentId)?.node
          : null)
      selectedId.value = fallback?.id ?? null
    }
  }

  function duplicateNode(nodeId: string) {
    const location = findNodeLocation(formSchema.value.fields, nodeId)
    if (!location) return

    const copy = cloneNodeWithFreshIds(
      location.node,
      formSchema.value.fields,
      true
    )
    const nextFields = insertNodeInTree(
      formSchema.value.fields,
      copy,
      location.parentId,
      location.index + 1
    )
    commitSchema({ ...formSchema.value, fields: nextFields })
    selectedId.value = copy.id
  }

  function copyNode(nodeId: string): boolean {
    const location = findNodeLocation(formSchema.value.fields, nodeId)
    if (!location) return false
    clipboardNode.value = cloneDeep(location.node)
    return true
  }

  function pasteNode(anchorId?: string | null): boolean {
    const source = clipboardNode.value
    if (!source) return false

    const copy = cloneNodeWithFreshIds(source, formSchema.value.fields, true)
    const refId = anchorId !== undefined ? anchorId : selectedId.value
    const anchorLoc = refId
      ? findNodeLocation(formSchema.value.fields, refId)
      : null

    if (anchorLoc) {
      // 选中容器且允许放入时，直接粘贴到容器内
      if (
        getWidgetDefinition(anchorLoc.node.type).capabilities.children &&
        canDropNodeInto(
          formSchema.value.fields,
          copy.type,
          null,
          anchorLoc.node.id
        )
      ) {
        const nextFields = insertNodeInTree(
          formSchema.value.fields,
          copy,
          anchorLoc.node.id
        )
        commitSchema({ ...formSchema.value, fields: nextFields })
        selectedId.value = copy.id
        return true
      }

      // 否则粘贴到同级锚点之后
      if (
        !anchorLoc.parentId ||
        canDropNodeInto(
          formSchema.value.fields,
          copy.type,
          null,
          anchorLoc.parentId
        )
      ) {
        const nextFields = insertNodeInTree(
          formSchema.value.fields,
          copy,
          anchorLoc.parentId,
          anchorLoc.index + 1
        )
        commitSchema({ ...formSchema.value, fields: nextFields })
        selectedId.value = copy.id
        return true
      }
    }

    const nextFields = insertNodeInTree(formSchema.value.fields, copy, null)
    commitSchema({ ...formSchema.value, fields: nextFields })
    selectedId.value = copy.id
    return true
  }

  function setNodeSpan(nodeId: string, span: FormGridSpan) {
    updateNode(
      nodeId,
      (current) => ({
        ...current,
        layout: { ...current.layout, span },
      }),
      'span'
    )
  }

  function addQuickFieldToContainer(
    containerId: string,
    type: ApprovalFormFieldType,
    label?: string
  ) {
    const paletteItem = PALETTE_GROUPS.flatMap((g) => g.items).find(
      (item) => item.type === type
    )
    if (!paletteItem) return false
    const ok = addFromPalette(paletteItem, containerId)
    if (ok && label && selectedId.value) {
      updateNode(selectedId.value, (current) => ({ ...current, label }))
    }
    return ok
  }

  function moveNodeStep(nodeId: string, offset: -1 | 1) {
    const location = findNodeLocation(formSchema.value.fields, nodeId)
    if (!location) return

    const siblings = location.parentId
      ? (findNodeLocation(formSchema.value.fields, location.parentId)?.node
          .children ?? [])
      : formSchema.value.fields
    const targetIndex = location.index + offset
    if (targetIndex < 0 || targetIndex >= siblings.length) return

    const { nodes: stripped, removed } = removeNodeFromTree(
      formSchema.value.fields,
      nodeId
    )
    if (!removed) return
    const nextFields = insertNodeInTree(
      stripped,
      removed,
      location.parentId,
      targetIndex
    )
    commitSchema({ ...formSchema.value, fields: nextFields })
    selectedId.value = nodeId
  }

  /* ==================== 拖拽交互 ==================== */

  function startPaletteDrag(item: PaletteItem) {
    dragSource.value = { kind: 'palette', item }
    dropTarget.value = null
    invalidDropContainerId.value = null
  }

  function startNodeDrag(node: FormNodeSchema) {
    selectedId.value = node.id
    dragSource.value = { kind: 'node', nodeId: node.id, type: node.type }
    dropTarget.value = null
    invalidDropContainerId.value = null
  }

  function endDrag() {
    dragSource.value = null
    dropTarget.value = null
    invalidDropContainerId.value = null
  }

  function canAcceptDrop(target: FormDropTarget): boolean {
    const source = dragSource.value
    if (!source) return false

    const dragType = source.kind === 'palette' ? source.item.type : source.type
    const dragNodeId = source.kind === 'node' ? source.nodeId : null

    if (target.targetId === null) return true
    if (dragNodeId && target.targetId === dragNodeId) {
      // 画布空白区兜底时锚点可能就是被拖节点自身（该行的最后一个节点），
      // 这里只用于提示落点，后续由 isNoOpNodeDrop 标记为无位移，不算「拖到自身」
      return Boolean(target.viaRoot)
    }

    if (target.position === 'inside') {
      return canDropNodeInto(
        formSchema.value.fields,
        dragType,
        dragNodeId,
        target.targetId
      )
    }

    const loc = findNodeLocation(formSchema.value.fields, target.targetId)
    if (!loc) return false
    return canDropNodeInto(
      formSchema.value.fields,
      dragType,
      dragNodeId,
      loc.parentId
    )
  }

  function isNoOpNodeDrop(target: FormDropTarget): boolean {
    const source = dragSource.value
    if (!source || source.kind !== 'node' || target.targetId === null) {
      return false
    }
    const originLoc = findNodeLocation(formSchema.value.fields, source.nodeId)
    if (!originLoc) return false

    if (target.position === 'inside') {
      if (originLoc.parentId !== target.targetId) return false
      const container = findNodeLocation(
        formSchema.value.fields,
        target.targetId
      )?.node
      return (
        Boolean(container?.children) &&
        originLoc.index === (container?.children?.length ?? 0) - 1
      )
    }

    const targetLoc = findNodeLocation(formSchema.value.fields, target.targetId)
    if (!targetLoc || originLoc.parentId !== targetLoc.parentId) return false

    const insertIdx =
      target.position === 'before' ? targetLoc.index : targetLoc.index + 1
    const adjustedIdx = originLoc.index < insertIdx ? insertIdx - 1 : insertIdx
    return adjustedIdx === originLoc.index
  }

  function setDropTarget(target: FormDropTarget | null) {
    if (!target) {
      dropTarget.value = null
      invalidDropContainerId.value = null
      return
    }
    const prev = dropTarget.value
    if (
      prev &&
      prev.targetId === target.targetId &&
      prev.position === target.position &&
      prev.viaRoot === target.viaRoot
    ) {
      return
    }
    if (!canAcceptDrop(target)) {
      dropTarget.value = null
      if (target.position === 'inside') {
        invalidDropContainerId.value = target.targetId
      } else if (target.targetId) {
        invalidDropContainerId.value =
          findNodeLocation(formSchema.value.fields, target.targetId)
            ?.parentId ?? null
      } else {
        invalidDropContainerId.value = null
      }
      return
    }
    invalidDropContainerId.value = null
    // 落点等于原位时保留目标并标记 noop：指示线照常提示「会停在这里」，
    // 卡片虚线高亮则跳过，避免把无位移的落点画成一次真实插入
    dropTarget.value = isNoOpNodeDrop(target)
      ? { ...target, noop: true }
      : target
  }

  function executeDrop(explicitTarget?: FormDropTarget | null) {
    const source = dragSource.value
    const target = explicitTarget ?? dropTarget.value
    endDrag()
    if (!source || !target) return false

    if (source.kind === 'palette') {
      if (target.targetId === null) {
        return addFromPalette(source.item, null)
      }
      if (target.position === 'inside') {
        return addFromPalette(source.item, target.targetId)
      }
      const loc = findNodeLocation(formSchema.value.fields, target.targetId)
      if (!loc) return false
      const insertIndex =
        target.position === 'before' ? loc.index : loc.index + 1
      return addFromPalette(source.item, loc.parentId, insertIndex)
    }

    // 现有节点拖拽重排 / 跨容器移动
    const dragId = source.nodeId
    if (target.targetId === dragId) return false

    let destParentId: string | null = null
    let destIndex: number | undefined

    if (target.targetId === null) {
      destParentId = null
      destIndex = undefined
    } else if (target.position === 'inside') {
      if (
        !canDropNodeInto(
          formSchema.value.fields,
          source.type,
          dragId,
          target.targetId
        )
      ) {
        return false
      }
      destParentId = target.targetId
      destIndex = undefined
    } else {
      const targetLoc = findNodeLocation(
        formSchema.value.fields,
        target.targetId
      )
      if (!targetLoc) return false
      if (
        !canDropNodeInto(
          formSchema.value.fields,
          source.type,
          dragId,
          targetLoc.parentId
        )
      ) {
        return false
      }
      destParentId = targetLoc.parentId
      destIndex =
        target.position === 'before' ? targetLoc.index : targetLoc.index + 1
    }

    const originLoc = findNodeLocation(formSchema.value.fields, dragId)
    if (!originLoc) return false

    // 同容器向下移动时，先移除源节点会使后续索引减 1
    if (
      originLoc.parentId === destParentId &&
      destIndex !== undefined &&
      originLoc.index < destIndex
    ) {
      destIndex -= 1
    }
    if (originLoc.parentId === destParentId && originLoc.index === destIndex) {
      return false
    }

    const { nodes: stripped, removed } = removeNodeFromTree(
      formSchema.value.fields,
      dragId
    )
    if (!removed) return false

    const nextFields = insertNodeInTree(
      stripped,
      removed,
      destParentId,
      destIndex
    )
    commitSchema({ ...formSchema.value, fields: nextFields })
    selectedId.value = dragId
    return true
  }

  /* ==================== 整表应用 / 追加 / 清空 ==================== */

  function applyFormSchema(nextSchema: ApprovalFormSchema) {
    commitSchema(cloneDeep(nextSchema))
    selectedId.value = nextSchema.fields[0]?.id ?? null
  }

  function remapFormulaRefs(
    formula: string,
    nameRemap: ReadonlyMap<string, string>
  ): string {
    if (nameRemap.size === 0) return formula
    return formula
      .replace(/\{([a-zA-Z_]\w*)\}/g, (match, field: string) => {
        const mapped = nameRemap.get(field)
        return mapped ? `{${mapped}}` : match
      })
      .replace(
        /\b(SUM|AVG|MAX|MIN|COUNT)\s*\(\s*([a-zA-Z_]\w*)\.([a-zA-Z_]\w*)\s*\)/gi,
        (_match, fn: string, subform: string, col: string) => {
          const nextSubform = nameRemap.get(subform) ?? subform
          const nextCol = nameRemap.get(col) ?? col
          return `${fn}(${nextSubform}.${nextCol})`
        }
      )
  }

  function remapNodeFormulas(
    nodes: readonly FormNodeSchema[],
    nameRemap: ReadonlyMap<string, string>
  ): FormNodeSchema[] {
    if (nameRemap.size === 0) return [...nodes]
    return nodes.map((node) => ({
      ...node,
      ...(node.formula
        ? { formula: remapFormulaRefs(node.formula, nameRemap) }
        : {}),
      ...(node.children?.length
        ? { children: remapNodeFormulas(node.children, nameRemap) }
        : {}),
    }))
  }

  function appendFormSchema(incoming: ApprovalFormSchema): string | null {
    let nextFields = [...formSchema.value.fields]
    const addedNodes: FormNodeSchema[] = []
    const idRemap = new Map<string, string>()
    const nameRemap = new Map<string, string>()

    for (const node of incoming.fields) {
      const cloned = cloneNodeWithFreshIds(node, nextFields, false, {
        idMap: idRemap,
        nameMap: nameRemap,
      })
      addedNodes.push(cloned)
      nextFields = [...nextFields, cloned]
    }

    const remappedAdded = remapNodeFormulas(addedNodes, nameRemap)
    nextFields = [...formSchema.value.fields, ...remappedAdded]

    const appendedRules: FormLinkageRule[] = (incoming.rules ?? [])
      .map((rule) => ({
        ...cloneDeep(rule),
        id: createFormNodeId('rule'),
        when: {
          ...rule.when,
          conditions: rule.when.conditions.map((cond) => ({
            ...cond,
            field: nameRemap.get(cond.field) ?? cond.field,
          })),
        },
        actions: rule.actions
          .map((action) => ({
            ...action,
            targetId: idRemap.get(action.targetId) ?? action.targetId,
          }))
          .filter((action) =>
            Boolean(findNodeLocation(nextFields, action.targetId))
          ),
      }))
      .filter((rule) => rule.actions.length > 0)

    commitSchema({
      ...formSchema.value,
      fields: nextFields,
      rules: [...(formSchema.value.rules ?? []), ...appendedRules],
    })

    const firstAddedId = remappedAdded[0]?.id ?? null
    if (firstAddedId) {
      selectedId.value = firstAddedId
    }
    return firstAddedId
  }

  function clearForm() {
    commitSchema({
      ...formSchema.value,
      fields: [],
      rules: [],
    })
    selectedId.value = null
  }

  /* ==================== 联动规则 CRUD ==================== */

  function addLinkageRule(targetId?: string) {
    const sourceField = dataNodes.value[0]
    const targetNode =
      (targetId ? nodeMap.value.get(targetId) : undefined) ??
      allNodes.value.find((n) => n.id !== sourceField?.id) ??
      allNodes.value[0]

    const newRule: FormLinkageRule = {
      id: createFormNodeId('rule'),
      name: `联动规则 ${(formSchema.value.rules?.length ?? 0) + 1}`,
      enabled: true,
      when: {
        logic: 'and',
        conditions: [
          {
            field: sourceField?.name ?? '',
            operator: 'eq',
            value: '',
          },
        ],
      },
      actions: targetNode ? [{ targetId: targetNode.id, effect: 'show' }] : [],
    }

    commitSchema({
      ...formSchema.value,
      rules: [...(formSchema.value.rules ?? []), newRule],
    })
    return newRule.id
  }

  function updateLinkageRule(
    ruleId: string,
    updater: (rule: FormLinkageRule) => FormLinkageRule,
    coalesceKey = ''
  ) {
    const nextRules = (formSchema.value.rules ?? []).map((rule) =>
      rule.id === ruleId ? updater(rule) : rule
    )
    commitSchema(
      { ...formSchema.value, rules: nextRules },
      { coalesceKey: coalesceKey ? `rule:${ruleId}:${coalesceKey}` : '' }
    )
  }

  function removeLinkageRule(ruleId: string) {
    const nextRules = (formSchema.value.rules ?? []).filter(
      (rule) => rule.id !== ruleId
    )
    commitSchema({ ...formSchema.value, rules: nextRules })
  }

  /* ==================== 撤销 / 重做 / 缩放 / 快捷键 ==================== */

  function undo() {
    const previous = history.value.at(-1)
    if (!previous) return
    future.value = [
      ...future.value,
      {
        schema: cloneDeep(formSchema.value),
        selectedId: selectedId.value,
      },
    ]
    history.value = history.value.slice(0, -1)
    commitSchema(cloneDeep(previous.schema), { recordHistory: false })
    selectedId.value = previous.selectedId
  }

  function redo() {
    const next = future.value.at(-1)
    if (!next) return
    history.value = [
      ...history.value,
      {
        schema: cloneDeep(formSchema.value),
        selectedId: selectedId.value,
      },
    ]
    future.value = future.value.slice(0, -1)
    commitSchema(cloneDeep(next.schema), { recordHistory: false })
    selectedId.value = next.selectedId
  }

  function zoomIn() {
    zoom.value = Math.min(1.4, Math.round((zoom.value + 0.1) * 10) / 10)
  }

  function zoomOut() {
    zoom.value = Math.max(0.6, Math.round((zoom.value - 0.1) * 10) / 10)
  }

  function resetZoom() {
    zoom.value = 1
  }

  function isEditableElement(target: EventTarget | null): boolean {
    return (
      target instanceof Element &&
      Boolean(
        target.closest(
          'input, textarea, select, [contenteditable="true"], .cm-editor, .ant-modal-wrap, .ant-drawer-content-wrapper, .ant-select, .ant-slider, .ant-segmented, [role="slider"]'
        )
      )
    )
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!options.isActive()) return
    if (isEditableElement(event.target)) return

    const mod = event.ctrlKey || event.metaKey
    const key = event.key.toLowerCase()

    if (mod && key === 'z') {
      event.preventDefault()
      if (event.shiftKey) redo()
      else undo()
      return
    }
    if (mod && key === 'y') {
      event.preventDefault()
      redo()
      return
    }
    if (mod && key === 'c' && selectedId.value) {
      event.preventDefault()
      copyNode(selectedId.value)
      return
    }
    if (mod && key === 'v' && clipboardNode.value) {
      event.preventDefault()
      pasteNode()
      return
    }
    if (mod && key === 'd' && selectedId.value) {
      event.preventDefault()
      duplicateNode(selectedId.value)
      return
    }
    if (
      (event.key === 'Delete' || event.key === 'Backspace') &&
      selectedId.value
    ) {
      event.preventDefault()
      removeNode(selectedId.value)
      return
    }
    if (event.key === 'Escape') {
      selectedId.value = null
      return
    }
    if (
      (event.key === 'ArrowUp' || event.key === 'ArrowDown') &&
      allNodes.value.length > 0
    ) {
      event.preventDefault()
      const idx = selectedId.value
        ? allNodes.value.findIndex((n) => n.id === selectedId.value)
        : -1
      const delta = event.key === 'ArrowUp' ? -1 : 1
      const nextIdx =
        idx === -1
          ? 0
          : Math.max(0, Math.min(allNodes.value.length - 1, idx + delta))
      selectedId.value = allNodes.value[nextIdx]?.id ?? null
    }
  }

  onMounted(() => window.addEventListener('keydown', handleKeydown))
  onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))

  return {
    formSchema,
    selectedId,
    selectedNode,
    selectedLocation,
    allNodes,
    dataNodes,
    nodeMap,
    validationIssues,
    errorIssues,
    errorNodeIds,
    viewport,
    zoom,
    zoomLabel,
    canUndo,
    canRedo,
    undoCount,
    redoCount,
    dragSource,
    dropTarget,
    invalidDropContainerId,
    hasClipboardNode,
    selectNode,
    addFromPalette,
    quickAddFromPalette,
    addQuickFieldToContainer,
    updateNode,
    setNodeSpan,
    applyUniformSpan,
    updateFormConfig,
    removeNode,
    duplicateNode,
    copyNode,
    pasteNode,
    moveNodeStep,
    startPaletteDrag,
    startNodeDrag,
    endDrag,
    canAcceptDrop,
    setDropTarget,
    executeDrop,
    applyFormSchema,
    appendFormSchema,
    clearForm,
    addLinkageRule,
    updateLinkageRule,
    removeLinkageRule,
    undo,
    redo,
    zoomIn,
    zoomOut,
    resetZoom,
  }
}
