import { Modal, message, notification } from 'antdv-next'
import { resolveSafeExternalUrl } from '@/utils'
import { createNodeId } from '../schema'
import type { EventFlowNode, EventFlowNodeType } from '../schema/types'
import type { RuntimeApi } from './runtime'

/**
 * 单个事件流节点的执行轨迹
 */
export interface EventFlowTraceEntry {
  nodeId: string
  type: EventFlowNodeType
  title: string
  status: 'success' | 'error' | 'skipped'
  duration: number
  branch?: string
  detail?: string
  output?: unknown
  timestamp: number
}

/**
 * 一次完整事件流执行日志（用于预览调试台实时查看）
 */
export interface EventFlowRunLog {
  id: string
  source: string
  eventName: string
  startedAt: number
  duration: number
  status: 'success' | 'error'
  entries: EventFlowTraceEntry[]
}

/**
 * 事件流节点元数据定义（编辑器与执行器共用单一数据源）
 */
export interface EventFlowNodeMeta {
  type: EventFlowNodeType
  label: string
  category: '数据与逻辑' | '组件交互' | '页面与反馈'
  icon: string
  accent: string
  description: string
  defaultConfig: Record<string, unknown>
  hasBranches?: boolean
}

export const EVENT_FLOW_NODE_META: EventFlowNodeMeta[] = [
  {
    type: 'requestApi',
    label: '请求接口',
    category: '数据与逻辑',
    icon: 'i-lucide:database-zap',
    accent: '#2563eb',
    description: '调用已配置的数据查询接口，并按成功/失败分支继续执行',
    defaultConfig: {
      queryId: '',
      params: '',
      assignVariable: '',
    },
    hasBranches: true,
  },
  {
    type: 'setVariable',
    label: '变量赋值',
    category: '数据与逻辑',
    icon: 'i-lucide:variable',
    accent: '#7c3aed',
    description: '更新页面或应用级变量，支持常量值或表达式求值',
    defaultConfig: {
      name: '',
      value: '',
      isExpression: false,
    },
  },
  {
    type: 'condition',
    label: '条件分支',
    category: '数据与逻辑',
    icon: 'i-lucide:git-branch',
    accent: '#d97706',
    description: '根据表达式或字段比较结果，分流至满足/不满足分支',
    defaultConfig: {
      mode: 'expression',
      expression: 'true',
      left: '',
      operator: 'eq',
      right: '',
    },
    hasBranches: true,
  },
  {
    type: 'runScript',
    label: '表达式运算',
    category: '数据与逻辑',
    icon: 'i-lucide:code-2',
    accent: '#0891b2',
    description: '在安全沙箱内计算表达式，产出结果写入 $prev 或指定变量',
    defaultConfig: {
      expression: '$prev',
      assignVariable: '',
    },
  },
  {
    type: 'delay',
    label: '延时等待',
    category: '数据与逻辑',
    icon: 'i-lucide:timer',
    accent: '#64748b',
    description: '暂停指定毫秒后再继续执行后续节点',
    defaultConfig: {
      ms: 500,
    },
  },
  {
    type: 'componentMethod',
    label: '调用组件方法',
    category: '组件交互',
    icon: 'i-lucide:component',
    accent: '#0d9488',
    description: '控制弹窗开关、表单校验/重置、表格刷新或任意组件显隐/禁用',
    defaultConfig: {
      targetNodeId: '',
      method: 'open',
      arg: '',
      isExpression: false,
    },
  },
  {
    type: 'confirm',
    label: '确认弹窗',
    category: '组件交互',
    icon: 'i-lucide:help-circle',
    accent: '#ea580c',
    description: '弹出二次确认对话框，用户点击确定或取消分别进入对应分支',
    defaultConfig: {
      title: '确认执行此操作？',
      content: '操作执行后可能影响当前数据状态，请确认是否继续。',
      okText: '确认',
      cancelText: '取消',
      okType: 'primary',
    },
    hasBranches: true,
  },
  {
    type: 'showMessage',
    label: '全局提示',
    category: '页面与反馈',
    icon: 'i-lucide:message-circle',
    accent: '#16a34a',
    description: '展示全局轻提示（支持 {{表达式}} 插值）',
    defaultConfig: {
      type: 'success',
      content: '操作成功',
      duration: 2,
    },
  },
  {
    type: 'showNotification',
    label: '通知提醒',
    category: '页面与反馈',
    icon: 'i-lucide:bell',
    accent: '#0284c7',
    description: '在页面角落弹出带标题与描述的通知卡片',
    defaultConfig: {
      type: 'info',
      title: '系统通知',
      description: '任务已完成处理',
      duration: 4.5,
    },
  },
  {
    type: 'navigate',
    label: '页面跳转',
    category: '页面与反馈',
    icon: 'i-lucide:route',
    accent: '#4f46e5',
    description: '切换到应用内其他低代码页面或跳转到指定路由',
    defaultConfig: {
      mode: 'page',
      pageId: '',
      path: '',
      query: '',
    },
  },
  {
    type: 'openUrl',
    label: '打开外链',
    category: '页面与反馈',
    icon: 'i-lucide:external-link',
    accent: '#6366f1',
    description: '在新窗口或当前窗口打开外部链接',
    defaultConfig: {
      url: 'https://',
      target: '_blank',
    },
  },
  {
    type: 'copy',
    label: '复制文本',
    category: '页面与反馈',
    icon: 'i-lucide:clipboard-copy',
    accent: '#059669',
    description: '将指定文本或表达式结果复制到剪贴板',
    defaultConfig: {
      text: '',
      tip: '已复制到剪贴板',
    },
  },
  {
    type: 'reloadPage',
    label: '刷新页面数据',
    category: '页面与反馈',
    icon: 'i-lucide:refresh-cw',
    accent: '#475569',
    description: '重新拉取页面全部自动查询接口',
    defaultConfig: {},
  },
]

const META_MAP = new Map<EventFlowNodeType, EventFlowNodeMeta>(
  EVENT_FLOW_NODE_META.map((item) => [item.type, item])
)

export function getEventFlowNodeMeta(
  type: EventFlowNodeType
): EventFlowNodeMeta {
  return (
    META_MAP.get(type) ?? {
      type,
      label: type,
      category: '数据与逻辑',
      icon: 'i-lucide:zap',
      accent: '#2563eb',
      description: '',
      defaultConfig: {},
    }
  )
}

export function createEventFlowNode(type: EventFlowNodeType): EventFlowNode {
  const meta = getEventFlowNodeMeta(type)
  const node: EventFlowNode = {
    id: createNodeId('flow'),
    type,
    title: meta.label,
    enabled: true,
    config: { ...meta.defaultConfig },
  }
  if (type === 'condition') {
    node.trueBranch = []
    node.falseBranch = []
  } else if (type === 'confirm') {
    node.okBranch = []
    node.cancelBranch = []
  } else if (type === 'requestApi') {
    node.successBranch = []
    node.errorBranch = []
  }
  return node
}

export function countEventFlowNodes(nodes?: EventFlowNode[]): number {
  if (!nodes?.length) return 0
  let total = 0
  for (const node of nodes) {
    total += 1
    total += countEventFlowNodes(node.trueBranch)
    total += countEventFlowNodes(node.falseBranch)
    total += countEventFlowNodes(node.okBranch)
    total += countEventFlowNodes(node.cancelBranch)
    total += countEventFlowNodes(node.successBranch)
    total += countEventFlowNodes(node.errorBranch)
  }
  return total
}

function interpolateText(
  template: string,
  runtime: RuntimeApi,
  scope: Record<string, unknown>
): string {
  if (!template.includes('{{')) return template
  return template.replace(/\{\{([^}]+)\}\}/g, (_, expr: string) => {
    const val = runtime.evaluate(expr.trim(), { fallback: '', scope })
    if (val === undefined || val === null) return ''
    return typeof val === 'object' ? JSON.stringify(val) : String(val)
  })
}

function resolveField(
  raw: unknown,
  isExpression: boolean,
  runtime: RuntimeApi,
  scope: Record<string, unknown>
): unknown {
  if (typeof raw !== 'string') return raw
  const trimmed = raw.trim()
  if (isExpression && trimmed) {
    return runtime.evaluate(trimmed, { fallback: undefined, scope })
  }
  if (trimmed.startsWith('{{') && trimmed.endsWith('}}')) {
    const inner = trimmed.slice(2, -2).trim()
    if (!inner.includes('{{')) {
      return runtime.evaluate(inner, { fallback: '', scope })
    }
  }
  if (raw.includes('{{')) {
    return interpolateText(raw, runtime, scope)
  }
  return raw
}

function parseJsonOrExpr(
  raw: unknown,
  runtime: RuntimeApi,
  scope: Record<string, unknown>
): Record<string, unknown> | undefined {
  if (!raw) return undefined
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>
  }
  const text = String(raw).trim()
  if (!text) return undefined
  try {
    const parsed = JSON.parse(text) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const resolved: Record<string, unknown> = {}
      for (const [key, value] of Object.entries(
        parsed as Record<string, unknown>
      )) {
        resolved[key] = resolveField(value, false, runtime, scope)
      }
      return resolved
    }
  } catch {
    const evaluated = runtime.evaluate(text, { fallback: undefined, scope })
    if (
      evaluated &&
      typeof evaluated === 'object' &&
      !Array.isArray(evaluated)
    ) {
      return evaluated as Record<string, unknown>
    }
  }
  return undefined
}

function compareCondition(
  left: unknown,
  operator: string,
  right: unknown
): boolean {
  switch (operator) {
    case 'eq':
      return String(left ?? '') === String(right ?? '')
    case 'neq':
      return String(left ?? '') !== String(right ?? '')
    case 'gt':
      return Number(left) > Number(right)
    case 'gte':
      return Number(left) >= Number(right)
    case 'lt':
      return Number(left) < Number(right)
    case 'lte':
      return Number(left) <= Number(right)
    case 'contains':
      return String(left ?? '').includes(String(right ?? ''))
    case 'truthy':
      return Boolean(left)
    case 'falsy':
      return !left
    default:
      return Boolean(left)
  }
}

function showConfirmDialog(config: {
  title: string
  content?: string
  okText?: string
  cancelText?: string
  okType?: string
}): Promise<boolean> {
  return new Promise((resolve) => {
    Modal.confirm({
      title: config.title || '确认执行',
      content: config.content || undefined,
      okText: config.okText || '确认',
      cancelText: config.cancelText || '取消',
      okType: (config.okType === 'danger' ? 'danger' : 'primary') as never,
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    })
  })
}

export interface ExecuteEventFlowOptions {
  source: string
  eventName: string
  payload?: unknown
}

/**
 * 递归执行 Marsview 可视化事件流，产出结构化调试轨迹
 */
export async function executeEventFlow(
  nodes: EventFlowNode[],
  runtime: RuntimeApi,
  options: ExecuteEventFlowOptions
): Promise<EventFlowRunLog> {
  const startedAt = Date.now()
  const entries: EventFlowTraceEntry[] = []
  let hasError = false
  let prevValue: unknown = options.payload

  async function runList(list: EventFlowNode[] | undefined) {
    if (!list?.length) return

    for (const node of list) {
      const meta = getEventFlowNodeMeta(node.type)
      const title = node.title || meta.label
      const stepStart = Date.now()

      if (node.enabled === false) {
        entries.push({
          nodeId: node.id,
          type: node.type,
          title,
          status: 'skipped',
          duration: 0,
          detail: '已禁用跳过',
          timestamp: stepStart,
        })
        continue
      }

      const scope: Record<string, unknown> = {
        $event: options.payload,
        event: options.payload,
        $prev: prevValue,
        prev: prevValue,
      }
      const cfg = node.config ?? {}

      try {
        switch (node.type) {
          case 'requestApi': {
            const queryId = String(cfg.queryId ?? '')
            if (!queryId) {
              throw new Error('未选择要执行的接口查询')
            }
            const overrideParams = parseJsonOrExpr(cfg.params, runtime, scope)
            const result = await runtime.runQuery(queryId, overrideParams)
            const queryState = runtime.queries[queryId]
            if (queryState?.error) {
              entries.push({
                nodeId: node.id,
                type: node.type,
                title,
                status: 'error',
                duration: Date.now() - stepStart,
                branch: '失败分支',
                detail: queryState.error,
                timestamp: stepStart,
              })
              prevValue = queryState.error
              await runList(node.errorBranch)
            } else {
              prevValue = result
              const assignVar = String(cfg.assignVariable ?? '').trim()
              if (assignVar) runtime.setVariable(assignVar, result)
              entries.push({
                nodeId: node.id,
                type: node.type,
                title,
                status: 'success',
                duration: Date.now() - stepStart,
                branch: '成功分支',
                detail: `查询 ${queryId} 完成`,
                output: result,
                timestamp: stepStart,
              })
              await runList(node.successBranch)
            }
            break
          }

          case 'setVariable': {
            const varName = String(cfg.name ?? '').trim()
            if (!varName) throw new Error('未指定目标变量名')
            const resolved = resolveField(
              cfg.value,
              Boolean(cfg.isExpression),
              runtime,
              scope
            )
            runtime.setVariable(varName, resolved)
            prevValue = resolved
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              detail: `${varName} = ${typeof resolved === 'object' ? JSON.stringify(resolved) : String(resolved)}`,
              output: resolved,
              timestamp: stepStart,
            })
            break
          }

          case 'condition': {
            let passed = false
            if (cfg.mode === 'compare') {
              const left = runtime.evaluate(String(cfg.left ?? ''), {
                fallback: cfg.left,
                scope,
              })
              const right = resolveField(cfg.right, false, runtime, scope)
              passed = compareCondition(
                left,
                String(cfg.operator ?? 'eq'),
                right
              )
            } else {
              passed = Boolean(
                runtime.evaluate(String(cfg.expression ?? 'false'), {
                  fallback: false,
                  scope,
                })
              )
            }
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              branch: passed ? '满足条件' : '不满足条件',
              detail: passed ? '结果: true' : '结果: false',
              output: passed,
              timestamp: stepStart,
            })
            await runList(passed ? node.trueBranch : node.falseBranch)
            break
          }

          case 'confirm': {
            const dialogTitle = String(
              resolveField(cfg.title ?? '确认执行？', false, runtime, scope)
            )
            const content = cfg.content
              ? String(resolveField(cfg.content, false, runtime, scope))
              : undefined
            const confirmed = await showConfirmDialog({
              title: dialogTitle,
              content,
              okText: String(cfg.okText ?? '确认'),
              cancelText: String(cfg.cancelText ?? '取消'),
              okType: String(cfg.okType ?? 'primary'),
            })
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              branch: confirmed ? '点击确定' : '点击取消',
              output: confirmed,
              timestamp: stepStart,
            })
            await runList(confirmed ? node.okBranch : node.cancelBranch)
            break
          }

          case 'componentMethod': {
            const targetNodeId = String(cfg.targetNodeId ?? '').trim()
            const method = String(cfg.method ?? '').trim()
            if (!targetNodeId || !method) {
              throw new Error('请选择目标组件与方法')
            }
            const rawArg = cfg.arg
            const resolvedArg =
              rawArg !== undefined && rawArg !== ''
                ? resolveField(
                    rawArg,
                    Boolean(cfg.isExpression),
                    runtime,
                    scope
                  )
                : undefined
            const output = await runtime.callComponentMethod(
              targetNodeId,
              method,
              resolvedArg
            )
            if (output !== undefined) prevValue = output
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              detail: `${targetNodeId}.${method}()`,
              output,
              timestamp: stepStart,
            })
            break
          }

          case 'showMessage': {
            const msgType = String(cfg.type ?? 'success') as
              | 'success'
              | 'info'
              | 'warning'
              | 'error'
            const content = String(
              resolveField(cfg.content ?? '', false, runtime, scope)
            )
            const duration = Number(cfg.duration ?? 2)
            const fn = message[msgType] ?? message.info
            fn({ content, duration })
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              detail: `[${msgType}] ${content}`,
              timestamp: stepStart,
            })
            break
          }

          case 'showNotification': {
            const noticeType = String(cfg.type ?? 'info') as
              | 'success'
              | 'info'
              | 'warning'
              | 'error'
            const noticeTitle = String(
              resolveField(cfg.title ?? '系统通知', false, runtime, scope)
            )
            const description = String(
              resolveField(cfg.description ?? '', false, runtime, scope)
            )
            const fn = notification[noticeType] ?? notification.info
            fn({
              title: noticeTitle,
              description,
              duration: Number(cfg.duration ?? 4.5),
            })
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              detail: `${noticeTitle}: ${description}`,
              timestamp: stepStart,
            })
            break
          }

          case 'navigate': {
            const mode = String(cfg.mode ?? 'page')
            const query = parseJsonOrExpr(cfg.query, runtime, scope)
            if (mode === 'page' && cfg.pageId) {
              runtime.switchPage(String(cfg.pageId))
              entries.push({
                nodeId: node.id,
                type: node.type,
                title,
                status: 'success',
                duration: Date.now() - stepStart,
                detail: `切换页面 -> ${String(cfg.pageId)}`,
                timestamp: stepStart,
              })
            } else {
              const path = String(
                resolveField(cfg.path ?? '', false, runtime, scope)
              )
              if (path) runtime.navigate(path, query)
              entries.push({
                nodeId: node.id,
                type: node.type,
                title,
                status: 'success',
                duration: Date.now() - stepStart,
                detail: `跳转路由 -> ${path}`,
                timestamp: stepStart,
              })
            }
            break
          }

          case 'openUrl': {
            const rawUrl = String(
              resolveField(cfg.url ?? '', false, runtime, scope)
            ).trim()
            if (rawUrl) {
              const safeUrl = resolveSafeExternalUrl(rawUrl)
              if (!safeUrl) {
                throw new Error(`已拦截不安全的链接地址: ${rawUrl}`)
              }
              const target = String(cfg.target ?? '_blank')
              window.open(
                safeUrl,
                target,
                target === '_blank' ? 'noopener,noreferrer' : undefined
              )
            }
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              detail: rawUrl,
              timestamp: stepStart,
            })
            break
          }

          case 'delay': {
            const ms = Math.max(0, Math.min(30000, Number(cfg.ms ?? 300)))
            await new Promise((resolve) => window.setTimeout(resolve, ms))
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              detail: `等待 ${ms}ms`,
              timestamp: stepStart,
            })
            break
          }

          case 'runScript': {
            const expr = String(cfg.expression ?? '').trim()
            const output = expr
              ? runtime.evaluate(expr, { fallback: undefined, scope })
              : prevValue
            prevValue = output
            const assignVar = String(cfg.assignVariable ?? '').trim()
            if (assignVar) runtime.setVariable(assignVar, output)
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              detail: assignVar ? `结果写入 ${assignVar}` : '表达式求值完成',
              output,
              timestamp: stepStart,
            })
            break
          }

          case 'copy': {
            const text = String(
              resolveField(cfg.text ?? '', false, runtime, scope)
            )
            if (text && navigator.clipboard) {
              await navigator.clipboard.writeText(text)
              if (cfg.tip !== '') {
                message.success(String(cfg.tip ?? '已复制到剪贴板'))
              }
            }
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              detail: text.slice(0, 60),
              timestamp: stepStart,
            })
            break
          }

          case 'reloadPage': {
            await runtime.refreshAutoQueries()
            entries.push({
              nodeId: node.id,
              type: node.type,
              title,
              status: 'success',
              duration: Date.now() - stepStart,
              detail: '已刷新页面自动查询',
              timestamp: stepStart,
            })
            break
          }
        }
      } catch (error) {
        hasError = true
        const errMsg = error instanceof Error ? error.message : String(error)
        entries.push({
          nodeId: node.id,
          type: node.type,
          title,
          status: 'error',
          duration: Date.now() - stepStart,
          detail: errMsg,
          timestamp: stepStart,
        })
      }
    }
  }

  await runList(nodes)

  return {
    id: createNodeId('run'),
    source: options.source,
    eventName: options.eventName,
    startedAt,
    duration: Date.now() - startedAt,
    status: hasError ? 'error' : 'success',
    entries,
  }
}
