import { formatAssigneeRuleLabel } from '../../utils/assignee'
import type {
  ApprovalAssigneeMode,
  ApprovalBranch,
  ApprovalConditionRule,
  ApprovalMultiMode,
  ApprovalNode,
  ApprovalUserRef,
  ConditionOperator,
} from '../../types'

export const assigneeModeText: Record<ApprovalAssigneeMode, string> = {
  initiator: '发起人本人',
  initiatorSelect: '发起人自选',
  supervisor: '直属主管',
  departmentSupervisor: '部门主管',
  role: '指定角色',
  user: '指定成员',
  formUser: '表单联系人',
  continuousSupervisor: '连续多级主管',
  matrix: '审批矩阵',
}

export const multiModeText: Record<ApprovalMultiMode, string> = {
  sequential: '依次审批',
  parallelAll: '会签全部同意',
  parallelAny: '或签一人同意',
  percent: '百分比通过',
}

const CONDITION_OP_SYMBOL: Record<ConditionOperator, string> = {
  eq: '=',
  neq: '≠',
  gt: '>',
  gte: '≥',
  lt: '<',
  lte: '≤',
  contains: '包含',
  between: '介于',
  in: '属于',
  notIn: '不属于',
  empty: '为空',
  notEmpty: '非空',
}

function formatConditionRule(rule: ApprovalConditionRule): string {
  const op = CONDITION_OP_SYMBOL[rule.operator]
  if (rule.operator === 'empty' || rule.operator === 'notEmpty') {
    return `${rule.label} ${op}`
  }
  if (rule.operator === 'between') {
    return `${rule.label} ${op} ${rule.value}~${rule.secondValue ?? ''}`
  }
  return `${rule.label} ${op} ${rule.value}`
}

/**
 * 格式化条件分支摘要（基于 v2 conditionGroups，供画布卡片与流程预览复用）
 */
export function formatBranchSummary(branch: ApprovalBranch): string {
  const activeGroups = branch.conditionGroups.filter((g) => g.rules.length > 0)
  if (activeGroups.length === 0) return '默认分支'
  return activeGroups
    .map((group) => {
      const joiner = group.logic === 'and' ? ' 且 ' : ' 或 '
      const text = group.rules.map(formatConditionRule).join(joiner)
      return activeGroups.length > 1 ? `(${text})` : text
    })
    .join(' 或 ')
}

export function formatUsers(users: readonly ApprovalUserRef[]) {
  if (!users.length) return '未指定成员'
  return users.map((user) => user.name).join('、')
}

export function formatTimeout(node: ApprovalNode) {
  if (!node.config.timeout.enabled) return '未启用超时'
  return `${node.config.timeout.hours}h 超时`
}

export function formatActionCount(node: ApprovalNode) {
  const hooks = node.config.nodeActions.filter((a) => a.enabled).length
  const base = `${node.config.actions.length} 个动作`
  return hooks > 0 ? `${base} · ${hooks} 个附加动作` : base
}

export function formatPrimaryAssigneeMode(node: ApprovalNode): string {
  const primary = node.config.assignee.rules[0]
  return primary ? assigneeModeText[primary.mode] : '未配置规则'
}

export function formatAssigneeDetail(node: ApprovalNode) {
  const { rules } = node.config.assignee
  if (rules.length === 0) return '未设置处理人'
  const primary = formatAssigneeRuleLabel(rules[0])
  return rules.length > 1 ? `${primary} (+${rules.length - 1} 规则)` : primary
}

export function getBranchCount(node: ApprovalNode) {
  return node.branches?.length ?? 0
}

export function getBranchRuleCount(node: ApprovalNode) {
  if (!node.branches?.length) return 0
  let count = 0
  for (const branch of node.branches) {
    for (const group of branch.conditionGroups) {
      count += group.rules.length
    }
  }
  return count
}
