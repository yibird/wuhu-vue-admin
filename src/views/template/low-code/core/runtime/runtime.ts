import { computed, reactive, ref, toValue, watch } from 'vue'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'
import { evaluateExpression, expressionFunctions } from '../expression'
import { componentRegistry } from '../registry'
import { clonePlain } from '../schema'
import { actionRegistry, parseValueSchema } from './actions'
import { executeQuery } from './datasource'
import { executeEventFlow } from './event-flow'
import type { EventFlowRunLog } from './event-flow'
import { createPermissionChecker } from './permissions'
import { runWorkflow as executeWorkflow } from './workflow'
import type { WorkflowRunResult } from './workflow'
import type {
  ApplicationSchema,
  ComponentSchema,
  EventFlowNode,
  FlatNodeRecord,
  PageSchema,
  QuerySchema,
} from '../schema/types'
import type { DeviceKind } from './style'
import type { PermissionUser } from './permissions'

export interface QueryState {
  data: unknown
  loading: boolean
  error: string | null
  updatedAt: number | null
}

export interface NodeRuntimeOverride {
  visible?: boolean
  disabled?: boolean
}

export type ComponentMethodHandler = (
  arg?: unknown
) => unknown | Promise<unknown>

export interface RuntimeOptions {
  schema: MaybeRefOrGetter<ApplicationSchema>
  page?: MaybeRefOrGetter<PageSchema | undefined>
  device?: DeviceKind | Ref<DeviceKind>
  user?: PermissionUser
  routeParams?: Record<string, string>
  navigate?: (path: string, query?: Record<string, unknown>) => void
  onSwitchPage?: (pageId: string) => void
  onWorkflowRun?: (workflowId: string, result: WorkflowRunResult) => void
}

export interface EvaluateOptions {
  fallback?: unknown
  scope?: Record<string, unknown>
}

export interface RuntimeApi {
  readonly schema: ComputedRef<ApplicationSchema>
  readonly app: ComputedRef<Record<string, unknown>>
  readonly page: ComputedRef<Record<string, unknown>>
  readonly variables: Record<string, unknown>
  readonly queries: Record<string, QueryState>
  readonly user: Record<string, unknown>
  readonly device: Ref<DeviceKind>
  readonly nodeOverrides: Record<string, NodeRuntimeOverride>
  readonly flowLogs: EventFlowRunLog[]
  evaluate: (expression: string, options?: EvaluateOptions) => unknown
  resolveValue: (value: unknown, fallback?: unknown) => unknown
  resolveProps: (
    node: ComponentSchema | FlatNodeRecord
  ) => Record<string, unknown>
  setVariable: (name: string, value: unknown) => void
  setVariables: (values: Record<string, unknown>) => void
  syncFromSchema: () => void
  runQuery: (
    id: string,
    overrideParams?: Record<string, unknown>
  ) => Promise<unknown>
  runAction: (id: string, env?: Record<string, unknown>) => Promise<unknown>
  runWorkflow: (id: string) => Promise<WorkflowRunResult>
  runEventFlow: (
    flow: EventFlowNode[],
    options: { source: string; eventName: string; payload?: unknown }
  ) => Promise<EventFlowRunLog>
  registerComponent: (
    nodeId: string,
    methods: Record<string, ComponentMethodHandler>
  ) => void
  unregisterComponent: (nodeId: string) => void
  callComponentMethod: (
    nodeId: string,
    method: string,
    arg?: unknown
  ) => Promise<unknown>
  resetNodeOverrides: () => void
  clearFlowLogs: () => void
  switchPage: (pageIdOrPath: string) => void
  runPageOnLoad: () => Promise<void>
  navigate: (path: string, query?: Record<string, unknown>) => void
  dispatch: (
    node: ComponentSchema | FlatNodeRecord,
    eventName: string,
    payload?: unknown
  ) => Promise<void>
  can: (resource: string, action: string) => boolean
  canAccessPage: (pageId: string) => boolean
  refreshAutoQueries: () => Promise<void>
  dispose: () => void
}

const QUERY_INITIAL: QueryState = {
  data: null,
  loading: false,
  error: null,
  updatedAt: null,
}

const MAX_FLOW_LOGS = 50

/**
 * Runtime：解析并执行 ApplicationSchema。
 * 设计器画布、运行预览弹窗、独立运行时页面共用同一套引擎。
 */
export function createRuntime(options: RuntimeOptions): RuntimeApi {
  const schemaRef = computed(() => toValue(options.schema))
  const pageRef = computed(
    () => toValue(options.page) ?? schemaRef.value.pages[0]
  )
  const device = (
    options.device && typeof options.device === 'object'
      ? options.device
      : ref(options.device ?? 'pc')
  ) as Ref<DeviceKind>
  const routeParams = options.routeParams ?? {}
  const user = reactive<Record<string, unknown>>(
    (options.user as Record<string, unknown> | undefined) ?? {
      id: 'anonymous',
      name: '预览用户',
      role: 'admin',
    }
  )

  const permissionChecker = computed(() =>
    createPermissionChecker(schemaRef.value.permissions, user as PermissionUser)
  )

  const app = computed<Record<string, unknown>>(() => ({
    id: schemaRef.value.app.id,
    name: schemaRef.value.app.name,
    version: schemaRef.value.app.version,
  }))

  const page = computed<Record<string, unknown>>(() => {
    const current = pageRef.value
    return {
      id: current?.id,
      name: current?.name,
      path: current?.path,
      params: routeParams,
    }
  })

  const variables = reactive<Record<string, unknown>>({})
  const queries = reactive<Record<string, QueryState>>({})
  const nodeOverrides = reactive<Record<string, NodeRuntimeOverride>>({})
  const flowLogs = reactive<EventFlowRunLog[]>([])
  const componentRegistryMap = new Map<
    string,
    Record<string, ComponentMethodHandler>
  >()

  function buildScope(extra?: Record<string, unknown>) {
    const scope: Record<string, unknown> = {
      app: app.value,
      page: page.value,
      variables,
      queries,
      user,
      functions: expressionFunctions,
    }
    if (extra) Object.assign(scope, extra)
    return scope
  }

  function evaluate(
    expression: string,
    evaluateOptions: EvaluateOptions = {}
  ): unknown {
    if (!expression) return evaluateOptions.fallback
    return evaluateExpression(expression, {
      fallback: evaluateOptions.fallback,
      scope: buildScope(evaluateOptions.scope),
      functions: expressionFunctions,
      silent: true,
    })
  }

  function resolveValue(value: unknown, fallback?: unknown): unknown {
    const schemaValue = parseValueSchema(value)
    if (!schemaValue) return value
    if (schemaValue.type === 'value') return schemaValue.value
    return evaluate(schemaValue.value, { fallback })
  }

  function syncFromSchema() {
    const current = schemaRef.value
    for (const query of current.queries) {
      if (!queries[query.id]) {
        queries[query.id] = reactive({ ...QUERY_INITIAL })
      }
    }
    for (const variable of current.variables) {
      if (!(variable.name in variables)) {
        variables[variable.name] = variable.initial
          ? clonePlain(resolveValue(variable.initial))
          : undefined
      }
    }
  }

  function resolveProps(node: ComponentSchema | FlatNodeRecord) {
    const resolved: Record<string, unknown> = {}
    const definition = componentRegistry.getDefinition(node.type)
    if (definition) {
      for (const [key, value] of Object.entries(definition.defaultProps)) {
        resolved[key] = clonePlain(value)
      }
      for (const field of definition.props) {
        if (
          field.defaultValue !== undefined &&
          resolved[field.key] === undefined
        ) {
          resolved[field.key] = clonePlain(field.defaultValue)
        }
      }
    }
    if (node.props) {
      Object.assign(resolved, node.props)
    }
    if (node.bindings) {
      for (const [key, expression] of Object.entries(node.bindings)) {
        if (!expression) continue
        resolved[key] = evaluate(expression, { fallback: node.props?.[key] })
      }
    }
    return resolved
  }

  function setVariable(name: string, value: unknown) {
    if (!name) return
    variables[name] = value
  }

  function setVariables(values: Record<string, unknown>) {
    Object.assign(variables, values)
  }

  function resolveQueryParams(
    query: QuerySchema,
    override?: Record<string, unknown>
  ) {
    const params: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(query.params ?? {})) {
      params[key] = resolveValue(value)
    }
    if (override) Object.assign(params, override)
    return params
  }

  async function runQuery(
    id: string,
    overrideParams?: Record<string, unknown>
  ) {
    const current = schemaRef.value
    const query = current.queries.find((item) => item.id === id)
    if (!query) return undefined
    let state = queries[id]
    if (!state) {
      state = reactive({ ...QUERY_INITIAL })
      queries[id] = state
    }
    state.loading = true
    state.error = null
    try {
      const dataSource = current.dataSources.find(
        (source) => source.id === query.dataSourceId
      )
      const raw = await executeQuery({
        query,
        dataSource,
        params: resolveQueryParams(query, overrideParams),
        resolveValue,
      })
      let data = raw
      if (query.transform) {
        data = evaluate(query.transform, {
          fallback: raw,
          scope: { _: raw },
        })
      }
      state.data = data
      state.updatedAt = Date.now()
      return data
    } catch (error) {
      state.error = error instanceof Error ? error.message : '查询执行失败'
      if (query.strict) throw error
      return undefined
    } finally {
      state.loading = false
    }
  }

  async function runAction(id: string, env: Record<string, unknown> = {}) {
    const action = schemaRef.value.actions.find((item) => item.id === id)
    if (!action) return undefined
    const definition = actionRegistry.get(action.type)
    if (!definition) {
      console.warn(`[low-code] 未注册的 Action 类型: ${action.type}`)
      return undefined
    }
    const params: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(action.params ?? {})) {
      params[key] = resolveValue(value)
    }
    return definition.handler({ params, runtime, env })
  }

  async function runWorkflow(id: string): Promise<WorkflowRunResult> {
    const workflow = schemaRef.value.workflows.find((item) => item.id === id)
    if (!workflow) {
      return { status: 'error', logs: [], error: new Error('工作流不存在') }
    }
    const result = await executeWorkflow(workflow, runtime)
    options.onWorkflowRun?.(id, result)
    return result
  }

  function registerComponent(
    nodeId: string,
    methods: Record<string, ComponentMethodHandler>
  ) {
    if (!nodeId) return
    componentRegistryMap.set(nodeId, methods)
  }

  function unregisterComponent(nodeId: string) {
    componentRegistryMap.delete(nodeId)
  }

  async function callComponentMethod(
    nodeId: string,
    method: string,
    arg?: unknown
  ): Promise<unknown> {
    if (method === 'show') {
      nodeOverrides[nodeId] = { ...nodeOverrides[nodeId], visible: true }
      return true
    }
    if (method === 'hide') {
      nodeOverrides[nodeId] = { ...nodeOverrides[nodeId], visible: false }
      return false
    }
    if (method === 'enable') {
      nodeOverrides[nodeId] = { ...nodeOverrides[nodeId], disabled: false }
      return true
    }
    if (method === 'disable') {
      nodeOverrides[nodeId] = { ...nodeOverrides[nodeId], disabled: true }
      return true
    }
    const handlers = componentRegistryMap.get(nodeId)
    const fn = handlers?.[method]
    if (!fn) {
      throw new Error(`组件 ${nodeId} 未暴露方法 ${method}（可能未处于运行态）`)
    }
    return fn(arg)
  }

  function resetNodeOverrides() {
    for (const key of Object.keys(nodeOverrides)) {
      delete nodeOverrides[key]
    }
  }

  function clearFlowLogs() {
    flowLogs.splice(0, flowLogs.length)
  }

  async function runEventFlow(
    flow: EventFlowNode[],
    flowOptions: { source: string; eventName: string; payload?: unknown }
  ): Promise<EventFlowRunLog> {
    const log = await executeEventFlow(flow, runtime, flowOptions)
    flowLogs.unshift(log)
    if (flowLogs.length > MAX_FLOW_LOGS) {
      flowLogs.splice(MAX_FLOW_LOGS)
    }
    return log
  }

  async function dispatch(
    node: ComponentSchema | FlatNodeRecord,
    eventName: string,
    payload?: unknown
  ) {
    const event = node.events?.find((item) => item.name === eventName)
    if (!event || event.enabled === false) return
    const env = { event: payload, $event: payload }
    if (event.flow?.length) {
      await runEventFlow(event.flow, {
        source: node.name || node.type || node.id,
        eventName,
        payload,
      })
    }
    for (const actionId of event.actions) {
      await runAction(actionId, env)
    }
  }

  function switchPage(pageIdOrPath: string) {
    const target = schemaRef.value.pages.find(
      (p) => p.id === pageIdOrPath || p.path === pageIdOrPath
    )
    if (target && options.onSwitchPage) {
      options.onSwitchPage(target.id)
      return
    }
    if (target) {
      navigate(target.path)
    }
  }

  async function runPageOnLoad() {
    const currentPage = pageRef.value
    if (!currentPage?.onLoad?.length) return
    await runEventFlow(currentPage.onLoad, {
      source: `页面「${currentPage.name}」`,
      eventName: 'onLoad',
    })
  }

  const intervalTimers: number[] = []

  function clearIntervals() {
    for (const timer of intervalTimers) {
      window.clearInterval(timer)
    }
    intervalTimers.length = 0
  }

  async function refreshAutoQueries() {
    syncFromSchema()
    clearIntervals()
    const current = schemaRef.value
    const tasks = current.queries
      .filter((query) => query.trigger === 'pageLoad')
      .map((query) => runQuery(query.id))

    for (const query of current.queries) {
      if (!query.interval || query.interval < 1000) continue
      const timer = window.setInterval(() => {
        runQuery(query.id)
      }, query.interval)
      intervalTimers.push(timer)
    }
    await Promise.all(tasks)
  }

  function navigate(path: string, query?: Record<string, unknown>) {
    if (options.navigate) {
      options.navigate(path, query)
      return
    }
    console.warn(`[low-code] 未配置路由跳转回调: ${path}`, query)
  }

  const stopSchemaWatch = watch(
    () => [schemaRef.value.queries, schemaRef.value.variables],
    () => syncFromSchema()
  )

  const runtime: RuntimeApi = {
    schema: schemaRef,
    app,
    page,
    variables,
    queries,
    user,
    device,
    nodeOverrides,
    flowLogs,
    evaluate,
    resolveValue,
    resolveProps,
    setVariable,
    setVariables,
    syncFromSchema,
    runQuery,
    runAction,
    runWorkflow,
    runEventFlow,
    registerComponent,
    unregisterComponent,
    callComponentMethod,
    resetNodeOverrides,
    clearFlowLogs,
    switchPage,
    runPageOnLoad,
    navigate,
    dispatch,
    can: (resource, action) => permissionChecker.value.can(resource, action),
    canAccessPage: (pageId) => permissionChecker.value.canAccessPage(pageId),
    refreshAutoQueries,
    dispose: () => {
      clearIntervals()
      stopSchemaWatch()
      componentRegistryMap.clear()
    },
  }

  syncFromSchema()
  return runtime
}
