import { SCHEMA_VERSION } from './types'
import type {
  ApplicationSchema,
  ComponentSchema,
  EventFlowNode,
  MaterialKind,
  MaterialSchema,
  MemberSchema,
  PageSchema,
} from './types'

type UnknownRecord = Record<string, unknown>

/**
 * 校验结果
 */
export interface SchemaValidationResult {
  valid: boolean
  errors: string[]
  schema?: ApplicationSchema
}

function isRecord(value: unknown): value is UnknownRecord {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function normalizeMaterialKind(raw: unknown): MaterialKind {
  if (raw === 'leaf' || raw === 'container' || raw === 'remote') return raw
  if (raw === 1) return 'container'
  if (raw === 2) return 'remote'
  return 'leaf'
}

/**
 * 将单个节点从 v2 或松散结构规范化为 v3 ComponentSchema
 */
export function normalizeComponentSchema(raw: unknown): ComponentSchema | null {
  if (!isRecord(raw)) return null
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
  const type =
    typeof raw.type === 'string' && raw.type.trim() ? raw.type.trim() : ''
  if (!id || !type) return null

  const legacyVisible =
    typeof raw.visible === 'string' && raw.visible.trim()
      ? raw.visible.trim()
      : undefined
  const legacyDisabled =
    typeof raw.disabled === 'string' && raw.disabled.trim()
      ? raw.disabled.trim()
      : undefined
  const rawCondition = isRecord(raw.condition) ? raw.condition : undefined
  const visible =
    typeof rawCondition?.visible === 'string' && rawCondition.visible.trim()
      ? rawCondition.visible.trim()
      : legacyVisible
  const disabled =
    typeof rawCondition?.disabled === 'string' && rawCondition.disabled.trim()
      ? rawCondition.disabled.trim()
      : legacyDisabled

  const rawMeta = isRecord(raw.meta) ? raw.meta : undefined
  const locked =
    typeof rawMeta?.locked === 'boolean'
      ? rawMeta.locked
      : typeof raw.locked === 'boolean'
        ? raw.locked
        : undefined
  const hidden =
    typeof rawMeta?.hidden === 'boolean'
      ? rawMeta.hidden
      : typeof raw.hidden === 'boolean'
        ? raw.hidden
        : undefined
  const materialVersion =
    typeof rawMeta?.materialVersion === 'string'
      ? rawMeta.materialVersion
      : undefined

  const node: ComponentSchema = {
    id,
    type,
  }

  if (typeof raw.name === 'string' && raw.name.trim()) {
    node.name = raw.name
  }
  if (isRecord(raw.props)) {
    node.props = { ...raw.props }
  }
  if (isRecord(raw.bindings)) {
    const bindings: Record<string, string> = {}
    for (const [key, val] of Object.entries(raw.bindings)) {
      if (typeof val === 'string') bindings[key] = val
    }
    if (Object.keys(bindings).length) node.bindings = bindings
  }
  if (isRecord(raw.style)) {
    node.style = raw.style as ComponentSchema['style']
  }
  if (Array.isArray(raw.events)) {
    const events = raw.events
      .filter(
        (item): item is UnknownRecord =>
          isRecord(item) && typeof item.name === 'string'
      )
      .map((item) => ({
        name: String(item.name),
        actions: Array.isArray(item.actions) ? item.actions.map(String) : [],
        flow: Array.isArray(item.flow)
          ? (item.flow as EventFlowNode[])
          : undefined,
        enabled: item.enabled === false ? false : undefined,
      }))
    if (events.length) node.events = events
  }
  if (visible || disabled) {
    node.condition = {}
    if (visible) node.condition.visible = visible
    if (disabled) node.condition.disabled = disabled
  }
  if (locked || hidden || materialVersion) {
    node.meta = {}
    if (locked) node.meta.locked = locked
    if (hidden) node.meta.hidden = hidden
    if (materialVersion) node.meta.materialVersion = materialVersion
  }
  if (Array.isArray(raw.children)) {
    const children = raw.children
      .map((child) => normalizeComponentSchema(child))
      .filter((child): child is ComponentSchema => child !== null)
    if (children.length) node.children = children
  }

  return node
}

/**
 * 规范化远程物料定义（兼容 v2 的数字 kind）
 */
export function normalizeMaterialSchema(raw: unknown): MaterialSchema | null {
  if (!isRecord(raw) || !isRecord(raw.definition) || !isRecord(raw.bundle)) {
    return null
  }
  const type = String(raw.type ?? raw.definition.type ?? '').trim()
  const name = String(raw.name ?? raw.definition.title ?? type).trim()
  if (!type) return null

  const formatRaw = raw.bundle.format
  const format =
    formatRaw === 'esm' || formatRaw === 'global' || formatRaw === 'inline'
      ? formatRaw
      : 'esm'

  return {
    id: String(raw.id ?? `material-${type}`),
    type,
    name,
    version: String(raw.version ?? raw.bundle.version ?? '1.0.0'),
    description:
      typeof raw.description === 'string' ? raw.description : undefined,
    icon: typeof raw.icon === 'string' ? raw.icon : undefined,
    category: typeof raw.category === 'string' ? raw.category : '远程物料',
    definition: {
      ...(raw.definition as unknown as MaterialSchema['definition']),
      type,
      title: String(raw.definition.title ?? name),
      category: String(raw.definition.category ?? raw.category ?? '远程物料'),
      kind: normalizeMaterialKind(raw.definition.kind),
      props: Array.isArray(raw.definition.props) ? raw.definition.props : [],
      events: Array.isArray(raw.definition.events) ? raw.definition.events : [],
      defaultProps: isRecord(raw.definition.defaultProps)
        ? { ...raw.definition.defaultProps }
        : {},
      renderer: undefined,
    },
    bundle: {
      url: String(raw.bundle.url ?? ''),
      format,
      version: String(raw.bundle.version ?? raw.version ?? '1.0.0'),
      globalName:
        typeof raw.bundle.globalName === 'string'
          ? raw.bundle.globalName
          : undefined,
      code: typeof raw.bundle.code === 'string' ? raw.bundle.code : undefined,
      integrity:
        typeof raw.bundle.integrity === 'string'
          ? raw.bundle.integrity
          : undefined,
      styles: Array.isArray(raw.bundle.styles)
        ? raw.bundle.styles.map(String).filter(Boolean)
        : undefined,
      timeout:
        typeof raw.bundle.timeout === 'number' ? raw.bundle.timeout : undefined,
    },
  }
}

/**
 * 校验并将任意 JSON（包含 v2 旧快照）迁移为合法的 v3 ApplicationSchema
 */
export function validateAndMigrateSchema(raw: unknown): SchemaValidationResult {
  const errors: string[] = []
  if (!isRecord(raw)) {
    return { valid: false, errors: ['Schema 根节点必须为 JSON 对象'] }
  }
  if (!isRecord(raw.app)) {
    errors.push('缺少 app 字段或格式不正确')
  }
  if (!Array.isArray(raw.pages) || raw.pages.length === 0) {
    errors.push('缺少 pages 字段或页面列表为空')
  }
  if (errors.length) {
    return { valid: false, errors }
  }

  const rawApp = raw.app as UnknownRecord
  const pages: PageSchema[] = []
  const seenPageIds = new Set<string>()

  for (const [index, entry] of (raw.pages as unknown[]).entries()) {
    if (!isRecord(entry)) {
      errors.push(`第 ${index + 1} 个页面结构无效`)
      continue
    }
    const id =
      typeof entry.id === 'string' && entry.id.trim()
        ? entry.id.trim()
        : `page-${index + 1}`
    if (seenPageIds.has(id)) {
      errors.push(`存在重复的页面 ID: ${id}`)
      continue
    }
    seenPageIds.add(id)
    const components = Array.isArray(entry.components)
      ? entry.components
          .map((item) => normalizeComponentSchema(item))
          .filter((item): item is ComponentSchema => item !== null)
      : []

    pages.push({
      id,
      name:
        typeof entry.name === 'string' && entry.name.trim()
          ? entry.name
          : `页面 ${index + 1}`,
      path:
        typeof entry.path === 'string' && entry.path.trim()
          ? entry.path
          : index === 0
            ? '/'
            : `/page-${index + 1}`,
      description:
        typeof entry.description === 'string' ? entry.description : undefined,
      onLoad: Array.isArray(entry.onLoad)
        ? (entry.onLoad as EventFlowNode[])
        : undefined,
      customCss:
        typeof entry.customCss === 'string' ? entry.customCss : undefined,
      components,
    })
  }

  if (!pages.length) {
    return { valid: false, errors: errors.length ? errors : ['没有有效页面'] }
  }

  const materials = Array.isArray(raw.materials)
    ? raw.materials
        .map((item) => normalizeMaterialSchema(item))
        .filter((item): item is MaterialSchema => item !== null)
    : undefined

  const schema: ApplicationSchema = {
    version: SCHEMA_VERSION,
    app: {
      id:
        typeof rawApp.id === 'string' && rawApp.id.trim()
          ? rawApp.id
          : 'low-code-demo',
      name:
        typeof rawApp.name === 'string' && rawApp.name.trim()
          ? rawApp.name
          : '低代码应用',
      description:
        typeof rawApp.description === 'string' ? rawApp.description : undefined,
      version:
        typeof rawApp.version === 'string' && rawApp.version.trim()
          ? rawApp.version
          : '1.0.0',
    },
    pages,
    dataSources: Array.isArray(raw.dataSources)
      ? (raw.dataSources as ApplicationSchema['dataSources'])
      : [],
    queries: Array.isArray(raw.queries)
      ? (raw.queries as ApplicationSchema['queries'])
      : [],
    actions: Array.isArray(raw.actions)
      ? (raw.actions as ApplicationSchema['actions'])
      : [],
    workflows: Array.isArray(raw.workflows)
      ? (raw.workflows as ApplicationSchema['workflows'])
      : [],
    variables: Array.isArray(raw.variables)
      ? (raw.variables as ApplicationSchema['variables'])
      : [],
    theme: isRecord(raw.theme)
      ? (raw.theme as ApplicationSchema['theme'])
      : undefined,
    permissions: isRecord(raw.permissions)
      ? (raw.permissions as unknown as ApplicationSchema['permissions'])
      : undefined,
    members: Array.isArray(raw.members)
      ? (raw.members as MemberSchema[])
      : undefined,
    materials: materials?.length ? materials : undefined,
  }

  return { valid: true, errors: [], schema }
}
