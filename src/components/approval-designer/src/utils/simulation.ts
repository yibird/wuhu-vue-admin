import dayjs from 'dayjs'
import type {
  ApprovalBranch,
  ApprovalConditionRule,
  ApprovalMatrixRow,
  ApprovalNode,
  ApprovalSimulationInput,
  ApprovalSimulationStep,
} from '../types'
import { getSimulationInputValue, resolveNodeAssignees } from './assignee'

function isEmptyValue(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true
  if (Array.isArray(value)) return value.length === 0
  return false
}

export function ruleMatches(
  rule: ApprovalConditionRule,
  input: ApprovalSimulationInput
): boolean {
  const rawValue = getSimulationInputValue(input, rule.field)
  const strValue = String(rawValue ?? '')
  const currentNum = Number(rawValue)
  const targetNum = Number(rule.value)
  const secondNum = Number(rule.secondValue)

  switch (rule.operator) {
    case 'empty':
      return isEmptyValue(rawValue)
    case 'notEmpty':
      return !isEmptyValue(rawValue)
    case 'eq':
      return strValue === String(rule.value)
    case 'neq':
      return strValue !== String(rule.value)
    case 'gt':
      return Number.isFinite(currentNum) && currentNum > targetNum
    case 'gte':
      return Number.isFinite(currentNum) && currentNum >= targetNum
    case 'lt':
      return Number.isFinite(currentNum) && currentNum < targetNum
    case 'lte':
      return Number.isFinite(currentNum) && currentNum <= targetNum
    case 'contains':
      return strValue.includes(String(rule.value))
    case 'between':
      return (
        Number.isFinite(currentNum) &&
        currentNum >= targetNum &&
        currentNum <= secondNum
      )
    case 'in': {
      const items = String(rule.value)
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean)
      return items.includes(strValue)
    }
    case 'notIn': {
      const items = String(rule.value)
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean)
      return !items.includes(strValue)
    }
    default:
      return false
  }
}

export function branchMatches(
  branch: ApprovalBranch,
  input: ApprovalSimulationInput
): boolean {
  return branch.conditionGroups.some((group) => {
    if (group.rules.length === 0) return false
    return group.logic === 'and'
      ? group.rules.every((rule) => ruleMatches(rule, input))
      : group.rules.some((rule) => ruleMatches(rule, input))
  })
}

function isDefaultBranch(branch: ApprovalBranch): boolean {
  return (
    branch.conditionGroups.length === 0 ||
    branch.conditionGroups.every((group) => group.rules.length === 0)
  )
}

function evalNodeActions(
  node: ApprovalNode,
  actor: string,
  runtimeInput: ApprovalSimulationInput,
  today: string
): string[] {
  const summaries: string[] = []
  for (const action of node.config.nodeActions) {
    if (!action.enabled) continue
    const timingLabel = action.timing === 'beforeEnter' ? '进入前' : '提交后'
    if (action.type === 'setField' && action.targetField) {
      const resolvedValue = (action.valueExpr ?? '')
        .replaceAll('${currentUser}', actor)
        .replaceAll('${currentDate}', today)
        .replaceAll('${nodeTitle}', node.title)
      runtimeInput.formValues[action.targetField] = resolvedValue
      summaries.push(
        `[${timingLabel}] 赋值 ${action.targetField} = ${resolvedValue}`
      )
    } else if (action.type === 'webhook') {
      summaries.push(
        `[${timingLabel}] 调用 Webhook ${action.webhookUrl || '(未填地址)'}`
      )
    } else if (action.type === 'notify') {
      summaries.push(`[${timingLabel}] 发送通知：${action.name}`)
    }
  }
  return summaries
}

interface SimulationState {
  previousApproverKey: string
  runtimeInput: ApprovalSimulationInput
  matrix: readonly ApprovalMatrixRow[]
  today: string
}

function walkSimulation(
  nodes: readonly ApprovalNode[],
  state: SimulationState,
  steps: ApprovalSimulationStep[]
) {
  for (const node of nodes) {
    if (node.type === 'condition') {
      const sorted = [...(node.branches ?? [])].sort(
        (a, b) => a.priority - b.priority
      )
      const matchedBranch =
        sorted.find(
          (branch) =>
            !isDefaultBranch(branch) &&
            branchMatches(branch, state.runtimeInput)
        ) ?? sorted.find(isDefaultBranch)

      steps.push({
        nodeId: node.id,
        title: node.title,
        status: 'passed',
        actor: '条件引擎',
        branchId: matchedBranch?.id,
        reason: matchedBranch ? `命中：${matchedBranch.title}` : '未命中分支',
      })

      if (matchedBranch) walkSimulation(matchedBranch.nodes, state, steps)
      continue
    }

    if (node.type === 'parallel') {
      steps.push({
        nodeId: node.id,
        title: node.title,
        status: 'passed',
        actor: '并行网关',
        reason: `并行执行 ${(node.branches ?? []).length} 条分支并等待汇合`,
      })
      for (const branch of node.branches ?? []) {
        walkSimulation(branch.nodes, state, steps)
      }
      continue
    }

    if (node.type === 'start') {
      const actor = state.runtimeInput.applicant || '发起人'
      const actionsTriggered = evalNodeActions(
        node,
        actor,
        state.runtimeInput,
        state.today
      )
      steps.push({
        nodeId: node.id,
        title: node.title,
        status: 'passed',
        actor,
        reason: `部门：${state.runtimeInput.department || '-'} · 校验通过`,
        actionsTriggered,
      })
      state.previousApproverKey = actor
      continue
    }

    if (node.type === 'end') {
      steps.push({
        nodeId: node.id,
        title: node.title,
        status: 'passed',
        actor: '流程引擎',
        reason: '审批记录归档完成',
      })
      continue
    }

    const { actors, isEmpty } = resolveNodeAssignees(
      node,
      state.runtimeInput,
      state.matrix
    )
    const actorText = isEmpty
      ? node.config.assignee.emptyStrategy === 'autoPass'
        ? '空审批人（自动通过）'
        : node.config.assignee.emptyStrategy === 'admin'
          ? '空审批人（转交管理员）'
          : '空审批人（报错拦截）'
      : actors.join('、')

    const actorKey = actors.join('|')
    const isApproverNode = node.type === 'approver' || node.type === 'handler'
    const shouldSkipAdjacent =
      isApproverNode &&
      node.config.assignee.skipAdjacentSameApprover &&
      Boolean(actorKey) &&
      actorKey === state.previousApproverKey

    const actionsTriggered = shouldSkipAdjacent
      ? []
      : evalNodeActions(node, actorText, state.runtimeInput, state.today)

    const routingHint =
      isApproverNode &&
      node.config.routing.rollbackResubmitMode === 'directToRejector'
        ? ' · 退回直达'
        : ''

    steps.push({
      nodeId: node.id,
      title: node.title,
      status: shouldSkipAdjacent
        ? 'skipped'
        : node.type === 'cc'
          ? 'pending'
          : 'passed',
      actor: actorText,
      reason: shouldSkipAdjacent
        ? '与上一审批节点处理人相同，已自动跳过'
        : isEmpty && node.config.assignee.emptyStrategy === 'autoPass'
          ? '未解析到处理人，按策略自动通过'
          : `${node.config.assignee.multiMode}${routingHint}${node.config.timeout.enabled ? ` · ${node.config.timeout.hours}h超时` : ''}`,
      actionsTriggered,
    })

    if (isApproverNode && actorKey) {
      state.previousApproverKey = actorKey
    }
  }
}

export function createSimulationSteps(
  nodes: readonly ApprovalNode[],
  input: ApprovalSimulationInput,
  matrix: readonly ApprovalMatrixRow[] = []
): ApprovalSimulationStep[] {
  const steps: ApprovalSimulationStep[] = []
  const state: SimulationState = {
    previousApproverKey: '',
    runtimeInput: {
      ...input,
      formValues: { ...input.formValues },
    },
    matrix,
    today: dayjs().format('YYYY-MM-DD'),
  }
  walkSimulation(nodes, state, steps)
  return steps
}
