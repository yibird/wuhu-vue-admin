import { cloneDeep } from 'es-toolkit/object/cloneDeep'
import type {
  ApprovalFormField,
  ApprovalFormFieldType,
  ApprovalFormSchema,
  FormGridSpan,
  FormLayoutConfig,
  FormLinkageCondition,
  FormLinkageRule,
  FormNodeSchema,
  FormValidationPreset,
} from '@/components/approval-designer'
import {
  createDefaultSerialNumberConfig,
  FORM_SCHEMA_URI,
  FORM_SCHEMA_VERSION,
} from '@/components/approval-designer'
import { validateFormula } from './formula'
import {
  cloneComponentProps,
  createFormNodeId,
  getWidgetDefinition,
  VALIDATION_PRESET_MAP,
  WIDGET_REGISTRY,
} from './registry'
import type { PaletteItem } from './registry'
import { buildCascaderTree, normalizeOptions } from './widgets/shared'
import type { CascaderTreeNode } from './widgets/shared'

export { buildCascaderTree, normalizeOptions }
export type { CascaderTreeNode }

const VALID_SPANS: readonly FormGridSpan[] = [6, 8, 12, 16, 18, 24]

/**
 * 表单 Schema 校验问题
 */
export interface FormSchemaValidationIssue {
  /**
   * @desc 问题唯一标识
   */
  id: string
  /**
   * @desc 严重程度
   */
  level: 'error' | 'warning'
  /**
   * @desc 问题标题
   */
  title: string
  /**
   * @desc 详细说明
   */
  description: string
  /**
   * @desc 关联节点 ID，便于点击定位
   */
  nodeId?: string
  /**
   * @desc 关联联动规则 ID，便于点击跳转到联动管理
   */
  ruleId?: string
}

/**
 * 节点在树中的位置信息
 */
export interface NodeLocation {
  /**
   * @desc 父容器节点 ID，根节点为 null
   */
  parentId: string | null
  /**
   * @desc 在同级列表中的索引
   */
  index: number
  /**
   * @desc 节点本体
   */
  node: FormNodeSchema
}

/**
 * 联动求值后的单节点运行时状态
 */
export interface EvaluatedFieldRuntime {
  /**
   * @desc 是否可见
   */
  visible: boolean
  /**
   * @desc 是否必填
   */
  required: boolean
  /**
   * @desc 是否禁用
   */
  disabled: boolean
  /**
   * @desc 是否只读
   */
  readonly: boolean
}

/**
 * 创建表单全局默认配置
 */
export function createDefaultFormConfig(): FormLayoutConfig {
  return {
    layout: 'horizontal',
    labelWidth: 104,
    labelAlign: 'right',
    size: 'middle',
    gutter: 16,
    colon: true,
    showSubmitButton: false,
    submitText: '提交审批',
    submitAlign: 'right',
    showResetButton: false,
    resetText: '重置',
    serialNumber: createDefaultSerialNumberConfig(),
  }
}

/**
 * 创建空表单 Schema
 */
export function createEmptyFormSchema(): ApprovalFormSchema {
  return {
    $schema: FORM_SCHEMA_URI,
    version: FORM_SCHEMA_VERSION,
    config: createDefaultFormConfig(),
    fields: [],
    rules: [],
  }
}

/**
 * 清洗字段标识，仅保留字母、数字和下划线
 */
export function sanitizeFieldName(value: string): string {
  return value.replace(/[^\w]/g, '_')
}

/**
 * 归一化栅格宽度到受支持的 24 栅格档位
 */
export function normalizeSpan(
  value: unknown,
  fallback: FormGridSpan = 24
): FormGridSpan {
  const num = Number(value)
  if (VALID_SPANS.includes(num as FormGridSpan)) return num as FormGridSpan
  return fallback
}

/**
 * 归一化单个节点（防御外部导入或手工编辑缺省字段）
 */
export function normalizeFormNode(
  raw: unknown,
  fallbackIndex = 0
): FormNodeSchema {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<
    string,
    unknown
  >
  const rawType = String(obj.type ?? 'text') as ApprovalFormFieldType
  const type: ApprovalFormFieldType =
    rawType in WIDGET_REGISTRY ? rawType : 'text'
  const def = getWidgetDefinition(type)

  const mergedProps = {
    ...cloneComponentProps(def.defaultProps),
    ...(obj.componentProps && typeof obj.componentProps === 'object'
      ? cloneComponentProps(obj.componentProps as Record<string, unknown>)
      : {}),
  }
  if (def.capabilities.options) {
    const normalizedOpts = normalizeOptions(mergedProps.options)
    mergedProps.options = normalizedOpts.length
      ? normalizedOpts
      : normalizeOptions(def.defaultProps.options)
  }

  const layoutObj =
    obj.layout && typeof obj.layout === 'object'
      ? (obj.layout as Record<string, unknown>)
      : {}
  const validationObj =
    obj.validation && typeof obj.validation === 'object'
      ? (obj.validation as Record<string, unknown>)
      : {}
  const stateObj =
    obj.state && typeof obj.state === 'object'
      ? (obj.state as Record<string, unknown>)
      : {}

  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : createFormNodeId(type)

  const name = def.capabilities.hasDataBinding
    ? sanitizeFieldName(
        typeof obj.name === 'string' && obj.name.trim()
          ? obj.name.trim()
          : `${type}_${fallbackIndex + 1}`
      )
    : undefined

  const rawPreset = validationObj.preset
  const preset =
    typeof rawPreset === 'string' &&
    VALIDATION_PRESET_MAP.has(rawPreset as FormValidationPreset)
      ? (rawPreset as FormValidationPreset)
      : undefined

  const node: FormNodeSchema = {
    id,
    ...(name !== undefined ? { name } : {}),
    type,
    label:
      typeof obj.label === 'string' && obj.label.trim()
        ? obj.label.trim()
        : def.label,
    ...(typeof obj.tooltip === 'string' && obj.tooltip.trim()
      ? { tooltip: obj.tooltip.trim() }
      : {}),
    ...(typeof obj.description === 'string' && obj.description.trim()
      ? { description: obj.description.trim() }
      : {}),
    ...(typeof obj.formula === 'string' && obj.formula.trim()
      ? { formula: obj.formula.trim() }
      : {}),
    layout: {
      span: normalizeSpan(layoutObj.span, def.defaultSpan),
      ...(layoutObj.labelHidden ? { labelHidden: true } : {}),
      ...(typeof layoutObj.labelWidth === 'number' && layoutObj.labelWidth > 0
        ? { labelWidth: layoutObj.labelWidth }
        : {}),
    },
    componentProps: mergedProps,
    ...(obj.defaultValue !== undefined
      ? { defaultValue: obj.defaultValue }
      : {}),
    validation: {
      required: Boolean(validationObj.required),
      ...(typeof validationObj.requiredMessage === 'string' &&
      validationObj.requiredMessage
        ? { requiredMessage: validationObj.requiredMessage }
        : {}),
      ...(typeof validationObj.minLength === 'number'
        ? { minLength: validationObj.minLength }
        : {}),
      ...(typeof validationObj.maxLength === 'number'
        ? { maxLength: validationObj.maxLength }
        : {}),
      ...(typeof validationObj.min === 'number'
        ? { min: validationObj.min }
        : {}),
      ...(typeof validationObj.max === 'number'
        ? { max: validationObj.max }
        : {}),
      ...(typeof validationObj.pattern === 'string' && validationObj.pattern
        ? { pattern: validationObj.pattern }
        : {}),
      ...(typeof validationObj.patternMessage === 'string' &&
      validationObj.patternMessage
        ? { patternMessage: validationObj.patternMessage }
        : {}),
      ...(preset ? { preset } : {}),
    },
    state: {
      disabled: Boolean(stateObj.disabled),
      readonly: Boolean(stateObj.readonly),
      hidden: Boolean(stateObj.hidden),
    },
  }

  if (def.capabilities.children) {
    const rawChildren = Array.isArray(obj.children) ? obj.children : []
    node.children = rawChildren.map((child, idx) => {
      const normalized = normalizeFormNode(child, idx)
      if (type === 'subform') {
        const childDef = getWidgetDefinition(normalized.type)
        if (!childDef.capabilities.allowedInSubform) {
          return {
            ...normalized,
            type: 'text',
            componentProps: { placeholder: '请输入', allowClear: true },
          }
        }
      }
      return normalized
    })
  }

  return node
}

/**
 * 归一化表单全局配置
 */
/**
 * 把 schema 中的标签对齐转换为 antd Form 的逻辑值
 *
 * antd 已弃用 left/right,统一改用 start/end(兼容 RTL 布局);
 * schema 与持久化数据仍保留 left/right,只在渲染边界转换。
 *
 * @param align schema 中的标签对齐
 * @returns antd Form 接受的标签对齐
 */
export function toFormLabelAlign(align: FormLayoutConfig['labelAlign']) {
  return align === 'left' ? 'start' : 'end'
}

export function normalizeFormConfig(raw: unknown): FormLayoutConfig {
  const defaults = createDefaultFormConfig()
  if (!raw || typeof raw !== 'object') return defaults
  const obj = raw as Record<string, unknown>
  return {
    layout: obj.layout === 'vertical' ? 'vertical' : 'horizontal',
    labelWidth:
      typeof obj.labelWidth === 'number' &&
      obj.labelWidth >= 60 &&
      obj.labelWidth <= 240
        ? Math.round(obj.labelWidth)
        : defaults.labelWidth,
    labelAlign: obj.labelAlign === 'left' ? 'left' : 'right',
    size: obj.size === 'small' || obj.size === 'large' ? obj.size : 'middle',
    gutter:
      typeof obj.gutter === 'number' && obj.gutter >= 0 && obj.gutter <= 40
        ? Math.round(obj.gutter)
        : defaults.gutter,
    colon: typeof obj.colon === 'boolean' ? obj.colon : defaults.colon,
    showSubmitButton:
      typeof obj.showSubmitButton === 'boolean'
        ? obj.showSubmitButton
        : defaults.showSubmitButton,
    submitText:
      typeof obj.submitText === 'string' && obj.submitText.trim()
        ? obj.submitText.trim()
        : defaults.submitText,
    submitAlign:
      obj.submitAlign === 'left' ||
      obj.submitAlign === 'center' ||
      obj.submitAlign === 'right' ||
      obj.submitAlign === 'block'
        ? obj.submitAlign
        : defaults.submitAlign,
    showResetButton:
      typeof obj.showResetButton === 'boolean'
        ? obj.showResetButton
        : defaults.showResetButton,
    resetText:
      typeof obj.resetText === 'string' && obj.resetText.trim()
        ? obj.resetText.trim()
        : defaults.resetText,
    serialNumber:
      obj.serialNumber && typeof obj.serialNumber === 'object'
        ? normalizeSerialNumberConfig(
            obj.serialNumber as Record<string, unknown>
          )
        : defaults.serialNumber,
  }
}

function normalizeSerialNumberConfig(raw: Record<string, unknown>) {
  const defaults = createDefaultSerialNumberConfig()
  const dateFormat =
    raw.dateFormat === 'YYYY' ||
    raw.dateFormat === 'YYYYMM' ||
    raw.dateFormat === 'YYYYMMDD' ||
    raw.dateFormat === 'none'
      ? raw.dateFormat
      : defaults.dateFormat
  const resetCycle =
    raw.resetCycle === 'never' ||
    raw.resetCycle === 'yearly' ||
    raw.resetCycle === 'monthly' ||
    raw.resetCycle === 'daily'
      ? raw.resetCycle
      : defaults.resetCycle
  const separator =
    raw.separator === '-' || raw.separator === '' || raw.separator === '/'
      ? raw.separator
      : defaults.separator
  const digits =
    typeof raw.digits === 'number' && raw.digits >= 3 && raw.digits <= 8
      ? Math.round(raw.digits)
      : defaults.digits

  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : defaults.enabled,
    prefix:
      typeof raw.prefix === 'string'
        ? raw.prefix.slice(0, 12)
        : defaults.prefix,
    dateFormat,
    digits,
    resetCycle,
    separator,
  }
}

/**
 * 归一化表单 Schema（补齐默认配置与节点缺省字段）
 */
export function normalizeFormSchema(
  formSchema: Pick<ApprovalFormSchema, 'fields'> &
    Partial<Pick<ApprovalFormSchema, 'config' | 'rules'>>
): ApprovalFormSchema {
  return {
    $schema: FORM_SCHEMA_URI,
    version: FORM_SCHEMA_VERSION,
    config: normalizeFormConfig(formSchema.config),
    fields: formSchema.fields.map((node, idx) => normalizeFormNode(node, idx)),
    rules: Array.isArray(formSchema.rules) ? cloneDeep(formSchema.rules) : [],
  }
}

/**
 * 从表单 Schema 派生扁平 ApprovalFormField[]，保持与流程节点条件/字段权限 100% 同步
 */
export function extractApprovalFormFields(
  formSchema: ApprovalFormSchema
): ApprovalFormField[] {
  const result: ApprovalFormField[] = []
  const seen = new Set<string>()

  const walk = (nodes: readonly FormNodeSchema[]) => {
    for (const node of nodes) {
      const def = getWidgetDefinition(node.type)

      if (node.type === 'section') {
        if (node.children?.length) walk(node.children)
        continue
      }

      if (!def.capabilities.hasDataBinding || !node.name) continue
      if (seen.has(node.name)) continue
      seen.add(node.name)

      const options = def.capabilities.options
        ? normalizeOptions(node.componentProps.options).map((opt) => opt.label)
        : undefined

      result.push({
        key: node.name,
        label: node.label,
        type: node.type,
        required: Boolean(node.validation?.required),
        placeholder:
          typeof node.componentProps.placeholder === 'string'
            ? node.componentProps.placeholder
            : undefined,
        defaultValue:
          node.defaultValue !== undefined && node.defaultValue !== null
            ? String(node.defaultValue)
            : undefined,
        options,
        multiple: Boolean(node.componentProps.multiple),
        clearable: node.componentProps.allowClear !== false,
        disabled: Boolean(node.state?.disabled),
        hidden: Boolean(node.state?.hidden),
        width: node.layout.span <= 12 ? 'half' : 'full',
        preset: node.validation?.preset,
      })
    }
  }

  walk(formSchema.fields)
  return result
}

/**
 * 收集树中所有节点（前序遍历）
 */
export function collectAllNodes(
  nodes: readonly FormNodeSchema[]
): FormNodeSchema[] {
  const list: FormNodeSchema[] = []
  const walk = (items: readonly FormNodeSchema[]) => {
    for (const item of items) {
      list.push(item)
      if (item.children?.length) walk(item.children)
    }
  }
  walk(nodes)
  return list
}

/**
 * 收集顶层及分组内可作为联动条件源的数据节点（不含子表列）
 */
export function collectTopLevelDataNodes(
  nodes: readonly FormNodeSchema[]
): FormNodeSchema[] {
  const list: FormNodeSchema[] = []
  const walk = (items: readonly FormNodeSchema[]) => {
    for (const item of items) {
      if (item.type === 'section') {
        if (item.children?.length) walk(item.children)
        continue
      }
      const def = getWidgetDefinition(item.type)
      if (def.capabilities.hasDataBinding && item.name) {
        list.push(item)
      }
    }
  }
  walk(nodes)
  return list
}

/**
 * 查找节点位置（父容器 ID + 同级下标）
 */
export function findNodeLocation(
  nodes: readonly FormNodeSchema[],
  targetId: string,
  parentId: string | null = null
): NodeLocation | null {
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i]
    if (node.id === targetId) {
      return { parentId, index: i, node }
    }
    if (node.children?.length) {
      const nested = findNodeLocation(node.children, targetId, node.id)
      if (nested) return nested
    }
  }
  return null
}

/**
 * 判断 candidateId 是否为 ancestorId 的后代节点（防止拖拽成环）
 */
export function isDescendantNode(
  nodes: readonly FormNodeSchema[],
  ancestorId: string,
  candidateId: string
): boolean {
  if (ancestorId === candidateId) return true
  const location = findNodeLocation(nodes, ancestorId)
  if (!location?.node.children?.length) return false
  return Boolean(
    findNodeLocation(location.node.children, candidateId, ancestorId)
  )
}

/**
 * 生成不重复的数据字段名
 */
export function generateUniqueFieldName(
  nodes: readonly FormNodeSchema[],
  prefix: string,
  scopeNodes?: readonly FormNodeSchema[]
): string {
  const base = sanitizeFieldName(prefix) || 'field'
  const existing = new Set(
    (scopeNodes ?? collectAllNodes(nodes))
      .map((item) => item.name)
      .filter((name): name is string => Boolean(name))
  )
  if (!existing.has(base)) return base
  let seq = 1
  while (existing.has(`${base}_${seq}`)) {
    seq += 1
  }
  return `${base}_${seq}`
}

/**
 * 根据面板条目创建新节点
 */
export function createNodeFromPalette(
  item: PaletteItem,
  existingNodes: readonly FormNodeSchema[],
  parentContainer?: FormNodeSchema | null
): FormNodeSchema {
  const def = getWidgetDefinition(item.type)
  const componentProps = {
    ...cloneComponentProps(def.defaultProps),
    ...(item.componentProps ? cloneComponentProps(item.componentProps) : {}),
  }

  const namePrefix = item.validationPreset ?? item.type
  const scopeNodes =
    parentContainer?.type === 'subform'
      ? (parentContainer.children ?? [])
      : existingNodes

  const node: FormNodeSchema = {
    id: createFormNodeId(item.type),
    ...(def.capabilities.hasDataBinding
      ? { name: generateUniqueFieldName(existingNodes, namePrefix, scopeNodes) }
      : {}),
    type: item.type,
    label: item.label,
    layout: {
      span: item.span ?? def.defaultSpan,
    },
    componentProps,
    ...(def.defaultValue !== undefined
      ? { defaultValue: cloneDeep(def.defaultValue) }
      : {}),
    validation: {
      required: false,
      ...(item.validationPreset ? { preset: item.validationPreset } : {}),
    },
    state: {
      disabled: false,
      readonly: false,
      hidden: false,
    },
  }

  if (def.capabilities.children) {
    node.children = item.createChildren ? item.createChildren() : []
  }

  return node
}

/**
 * 不可变插入节点到指定父容器与位置
 */
export function insertNodeInTree(
  nodes: readonly FormNodeSchema[],
  newNode: FormNodeSchema,
  parentId: string | null,
  index?: number
): FormNodeSchema[] {
  if (parentId === null) {
    const next = [...nodes]
    const pos =
      index === undefined
        ? next.length
        : Math.max(0, Math.min(index, next.length))
    next.splice(pos, 0, newNode)
    return next
  }

  return nodes.map((node) => {
    if (node.id === parentId) {
      const children = [...(node.children ?? [])]
      const pos =
        index === undefined
          ? children.length
          : Math.max(0, Math.min(index, children.length))
      children.splice(pos, 0, newNode)
      return { ...node, children }
    }
    if (node.children?.length) {
      return {
        ...node,
        children: insertNodeInTree(node.children, newNode, parentId, index),
      }
    }
    return node
  })
}

/**
 * 不可变移除节点，返回新树与被移除的节点
 */
export function removeNodeFromTree(
  nodes: readonly FormNodeSchema[],
  targetId: string
): { nodes: FormNodeSchema[]; removed: FormNodeSchema | null } {
  let removed: FormNodeSchema | null = null

  const walk = (list: readonly FormNodeSchema[]): FormNodeSchema[] => {
    const next: FormNodeSchema[] = []
    for (const node of list) {
      if (node.id === targetId) {
        removed = node
        continue
      }
      if (node.children?.length) {
        const updatedChildren = walk(node.children)
        next.push(
          updatedChildren === node.children
            ? node
            : { ...node, children: updatedChildren }
        )
      } else {
        next.push(node)
      }
    }
    return next
  }

  return { nodes: walk(nodes), removed }
}

/**
 * 不可变更新节点
 */
export function updateNodeInTree(
  nodes: readonly FormNodeSchema[],
  targetId: string,
  updater: (node: FormNodeSchema) => FormNodeSchema
): FormNodeSchema[] {
  return nodes.map((node) => {
    if (node.id === targetId) {
      return updater(node)
    }
    if (node.children?.length) {
      return {
        ...node,
        children: updateNodeInTree(node.children, targetId, updater),
      }
    }
    return node
  })
}

/**
 * 深度克隆节点并重新分配唯一 id 与不重复的字段名
 */
export function cloneNodeWithFreshIds(
  source: FormNodeSchema,
  existingNodes: readonly FormNodeSchema[],
  appendCopySuffix = true,
  remaps?: {
    idMap?: Map<string, string>
    nameMap?: Map<string, string>
  }
): FormNodeSchema {
  const cloned = cloneDeep(source)
  const usedNames = new Set(
    collectAllNodes(existingNodes)
      .map((item) => item.name)
      .filter((name): name is string => Boolean(name))
  )

  const reassign = (node: FormNodeSchema, isRoot: boolean): FormNodeSchema => {
    const nextId = createFormNodeId(node.type)
    remaps?.idMap?.set(node.id, nextId)
    let nextName = node.name
    if (nextName) {
      const base = nextName
      let seq = 1
      while (usedNames.has(nextName)) {
        nextName = `${base}_${seq++}`
      }
      usedNames.add(nextName)
      if (nextName !== base) {
        remaps?.nameMap?.set(base, nextName)
      }
    }
    return {
      ...node,
      id: nextId,
      ...(nextName !== undefined ? { name: nextName } : {}),
      label: isRoot && appendCopySuffix ? `${node.label} 副本` : node.label,
      ...(node.children
        ? { children: node.children.map((child) => reassign(child, false)) }
        : {}),
    }
  }

  return reassign(cloned, true)
}

/**
 * 检查拖拽放置是否合法（禁止嵌套自环、禁止非法组件放入子表）
 */
export function canDropNodeInto(
  tree: readonly FormNodeSchema[],
  dragType: ApprovalFormFieldType,
  dragNodeId: string | null,
  targetParentId: string | null
): boolean {
  if (targetParentId === null) return true
  if (dragNodeId && isDescendantNode(tree, dragNodeId, targetParentId)) {
    return false
  }
  const parentLoc = findNodeLocation(tree, targetParentId)
  if (!parentLoc) return false

  const parentNode = parentLoc.node
  const dragDef = getWidgetDefinition(dragType)
  if (parentNode.type === 'subform') {
    return dragDef.capabilities.allowedInSubform
  }
  if (parentNode.type === 'section') {
    // 分组区块避免无限嵌套分组，允许普通字段、展示组件和明细子表
    return dragType !== 'section'
  }
  return false
}

/**
 * 全面校验表单 Schema，返回阻塞错误与可优化警告
 */
export function validateFormSchema(
  formSchema: ApprovalFormSchema
): FormSchemaValidationIssue[] {
  const issues: FormSchemaValidationIssue[] = []
  const allNodes = collectAllNodes(formSchema.fields)
  const dataNodes = allNodes.filter(
    (node) => getWidgetDefinition(node.type).capabilities.hasDataBinding
  )

  if (dataNodes.length === 0) {
    issues.push({
      id: 'form-empty',
      level: 'error',
      title: '表单至少需要一个数据字段',
      description: '请从左侧组件库拖入字段，或使用 AI 一键生成表单。',
    })
    return issues
  }

  // 顶层与分组内字段名不能重复；明细子表内部列字段名单独查重
  const topNameCount = new Map<string, FormNodeSchema[]>()
  const inspectScope = (
    nodes: readonly FormNodeSchema[],
    inSubform: boolean
  ) => {
    const subNameCount = new Map<string, FormNodeSchema[]>()
    for (const node of nodes) {
      const def = getWidgetDefinition(node.type)
      if (!node.label.trim()) {
        issues.push({
          id: `${node.id}-empty-label`,
          level: 'error',
          nodeId: node.id,
          title: '存在未命名的组件',
          description: `组件类型「${def.label}」的标题不能为空。`,
        })
      }

      if (def.capabilities.hasDataBinding) {
        const key = node.name?.trim() ?? ''
        if (!key) {
          issues.push({
            id: `${node.id}-empty-name`,
            level: 'error',
            nodeId: node.id,
            title: `「${node.label || def.label}」缺少字段名`,
            description:
              '请设置唯一的字母/数字/下划线标识，便于数据落库与条件引用。',
          })
        } else if (!/^[a-zA-Z_]\w*$/.test(key)) {
          issues.push({
            id: `${node.id}-invalid-name`,
            level: 'warning',
            nodeId: node.id,
            title: `「${node.label}」字段标识格式建议优化`,
            description: `当前标识「${key}」建议以字母开头，仅使用字母、数字和下划线。`,
          })
        } else {
          const map = inSubform ? subNameCount : topNameCount
          map.set(key, [...(map.get(key) ?? []), node])
        }
      }

      if (def.capabilities.options) {
        const options = normalizeOptions(node.componentProps.options)
        if (options.length === 0) {
          issues.push({
            id: `${node.id}-empty-options`,
            level: 'error',
            nodeId: node.id,
            title: `「${node.label}」未配置可选项`,
            description: '选择类控件至少需要一个有效选项。',
          })
        } else {
          const seenValues = new Set<string>()
          const hasDup = options.some((opt) => {
            if (seenValues.has(opt.value)) return true
            seenValues.add(opt.value)
            return false
          })
          if (hasDup) {
            issues.push({
              id: `${node.id}-dup-options`,
              level: 'warning',
              nodeId: node.id,
              title: `「${node.label}」存在重复的选项存储值`,
              description: '重复的存储值会导致选中回显异常，建议修正。',
            })
          }
        }
      }

      if (
        (node.type === 'number' || node.type === 'money') &&
        node.formula?.trim()
      ) {
        const formulaErr = validateFormula(node.formula, formSchema, node.name)
        if (formulaErr) {
          issues.push({
            id: `${node.id}-bad-formula`,
            level: 'error',
            nodeId: node.id,
            title: `「${node.label}」计算公式有误`,
            description: formulaErr,
          })
        }
      }

      if (node.validation?.pattern) {
        try {
          new RegExp(node.validation.pattern)
        } catch {
          issues.push({
            id: `${node.id}-bad-regex`,
            level: 'error',
            nodeId: node.id,
            title: `「${node.label}」正则表达式语法有误`,
            description: '请检查自定义校验正则是否完整闭合。',
          })
        }
      }

      if (node.type === 'subform') {
        const cols = node.children ?? []
        if (cols.length === 0) {
          issues.push({
            id: `${node.id}-empty-subform`,
            level: 'error',
            nodeId: node.id,
            title: `明细子表「${node.label}」缺少子表列`,
            description: '请向明细子表中拖入至少一个字段作为明细列。',
          })
        } else {
          inspectScope(cols, true)
        }
      } else if (node.type === 'section' && node.children?.length) {
        inspectScope(node.children, false)
      }
    }

    if (inSubform) {
      for (const [name, list] of subNameCount) {
        if (list.length > 1) {
          list.forEach((dup) => {
            issues.push({
              id: `${dup.id}-dup-sub-name`,
              level: 'error',
              nodeId: dup.id,
              title: `明细列字段标识「${name}」重复`,
              description: '同一明细子表内的列字段标识必须唯一。',
            })
          })
        }
      }
    }
  }

  inspectScope(formSchema.fields, false)

  for (const [name, list] of topNameCount) {
    if (list.length > 1) {
      list.forEach((dup) => {
        issues.push({
          id: `${dup.id}-dup-name`,
          level: 'error',
          nodeId: dup.id,
          title: `表单字段标识「${name}」重复`,
          description: `字段「${dup.label}」与其他字段共用标识「${name}」，请修改。`,
        })
      })
    }
  }

  // 校验联动规则中的字段引用与目标节点是否有效
  const allNodeIdSet = new Set(allNodes.map((n) => n.id))
  for (const rule of formSchema.rules ?? []) {
    if (!rule.enabled) continue
    if (rule.actions.length === 0) {
      issues.push({
        id: `${rule.id}-empty-actions`,
        level: 'warning',
        ruleId: rule.id,
        title: `联动规则「${rule.name}」未配置执行动作`,
        description: '请添加至少一条显隐、必填、只读或禁用动作，或禁用该规则。',
      })
    }
    for (const cond of rule.when.conditions) {
      if (!cond.field || !topNameCount.has(cond.field)) {
        issues.push({
          id: `${rule.id}-bad-cond-${cond.field || 'empty'}`,
          level: 'error',
          ruleId: rule.id,
          title: `联动规则「${rule.name}」监听字段无效`,
          description: cond.field
            ? `监听字段「${cond.field}」已不存在，请重新选择。`
            : '请为联动条件选择有效的监听字段。',
        })
        break
      }
    }
    for (const act of rule.actions) {
      if (!act.targetId || !allNodeIdSet.has(act.targetId)) {
        issues.push({
          id: `${rule.id}-bad-target`,
          level: 'error',
          ruleId: rule.id,
          title: `联动规则「${rule.name}」目标组件失效`,
          description: '动作指向的目标组件已不存在，请重新指定。',
        })
        break
      }
    }
  }

  return issues
}

/**
 * 解析并校验导入的表单 Schema JSON
 */
export function parseFormSchemaJson(text: string): {
  schema?: ApprovalFormSchema
  error?: string
} {
  try {
    const raw: unknown = JSON.parse(text)
    if (!raw || typeof raw !== 'object') {
      return { error: 'JSON 根节点必须为对象' }
    }
    const obj = raw as Record<string, unknown>

    if (obj.version !== FORM_SCHEMA_VERSION) {
      return {
        error: `仅支持 version 为 "${FORM_SCHEMA_VERSION}" 的表单 Schema`,
      }
    }
    if (!Array.isArray(obj.fields)) {
      return { error: '表单 Schema 必须包含 fields 数组' }
    }

    return {
      schema: normalizeFormSchema({
        config: obj.config as FormLayoutConfig | undefined,
        fields: obj.fields as FormNodeSchema[],
        rules: Array.isArray(obj.rules)
          ? (obj.rules as FormLinkageRule[])
          : undefined,
      }),
    }
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'JSON 解析失败',
    }
  }
}

/**
 * 评估单条联动条件
 */
function matchCondition(
  condition: FormLinkageCondition,
  formData: Record<string, unknown>
): boolean {
  const actual = formData[condition.field]
  const expected = condition.value ?? ''

  switch (condition.operator) {
    case 'empty':
      return (
        actual === undefined ||
        actual === null ||
        actual === '' ||
        (Array.isArray(actual) && actual.length === 0)
      )
    case 'notEmpty':
      return !(
        actual === undefined ||
        actual === null ||
        actual === '' ||
        (Array.isArray(actual) && actual.length === 0)
      )
    case 'eq':
      return String(actual ?? '') === String(expected)
    case 'neq':
      return String(actual ?? '') !== String(expected)
    case 'gt':
      return (
        actual !== '' &&
        actual !== undefined &&
        Number(actual) > Number(expected)
      )
    case 'gte':
      return (
        actual !== '' &&
        actual !== undefined &&
        Number(actual) >= Number(expected)
      )
    case 'lt':
      return (
        actual !== '' &&
        actual !== undefined &&
        Number(actual) < Number(expected)
      )
    case 'lte':
      return (
        actual !== '' &&
        actual !== undefined &&
        Number(actual) <= Number(expected)
      )
    case 'contains':
      if (Array.isArray(actual)) {
        return actual.map(String).includes(String(expected))
      }
      return String(actual ?? '').includes(String(expected))
    default:
      return false
  }
}

/**
 * 执行声明式联动规则，返回每个节点当前的可见性/必填/禁用状态（零 eval，纯函数）
 */
export function evaluateLinkageRules(
  formSchema: ApprovalFormSchema,
  formData: Record<string, unknown>
): Record<string, EvaluatedFieldRuntime> {
  const runtime: Record<string, EvaluatedFieldRuntime> = {}

  for (const node of collectAllNodes(formSchema.fields)) {
    runtime[node.id] = {
      visible: !node.state?.hidden,
      required: Boolean(node.validation?.required),
      disabled: Boolean(node.state?.disabled),
      readonly: Boolean(node.state?.readonly),
    }
  }

  for (const rule of formSchema.rules ?? []) {
    if (!rule.enabled || !rule.when.conditions.length || !rule.actions.length) {
      continue
    }

    const matched =
      rule.when.logic === 'or'
        ? rule.when.conditions.some((cond) => matchCondition(cond, formData))
        : rule.when.conditions.every((cond) => matchCondition(cond, formData))

    if (!matched) continue

    for (const action of rule.actions) {
      const state = runtime[action.targetId]
      if (!state) continue
      switch (action.effect) {
        case 'show':
          state.visible = true
          break
        case 'hide':
          state.visible = false
          break
        case 'require':
          state.required = true
          break
        case 'optional':
          state.required = false
          break
        case 'disable':
          state.disabled = true
          break
        case 'enable':
          state.disabled = false
          break
        case 'readonly':
          state.readonly = true
          break
        case 'editable':
          state.readonly = false
          break
      }
    }
  }

  return runtime
}

/**
 * 统计当前表单数据命中的启用联动规则数量
 */
export function countMatchedLinkageRules(
  formSchema: ApprovalFormSchema,
  formData: Record<string, unknown>
): number {
  let count = 0
  for (const rule of formSchema.rules ?? []) {
    if (!rule.enabled || !rule.when.conditions.length || !rule.actions.length) {
      continue
    }
    const matched =
      rule.when.logic === 'or'
        ? rule.when.conditions.some((cond) => matchCondition(cond, formData))
        : rule.when.conditions.every((cond) => matchCondition(cond, formData))
    if (matched) count += 1
  }
  return count
}
