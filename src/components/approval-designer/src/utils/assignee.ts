import type {
  ApprovalAssigneeRule,
  ApprovalMatrixRow,
  ApprovalNode,
  ApprovalSimulationInput,
  ApprovalUserRef,
} from '../types'

/**
 * 读取仿真输入中的表单字段或系统发起人维度值
 */
export function getSimulationInputValue(
  input: ApprovalSimulationInput,
  field: string
): unknown {
  if (field === '__initiator__') return input.applicant
  if (field === '__initiatorDept__') return input.department
  if (field === '__initiatorRole__') return input.initiatorRole
  return input.formValues[field]
}

/**
 * 按「部门 × 矩阵角色」查找命中的审批矩阵成员（先精确匹配部门，再回退 '*' 全局行）
 */
export function resolveMatrixApprovers(
  matrix: readonly ApprovalMatrixRow[],
  department: string,
  role: string
): ApprovalUserRef[] {
  const dept = department.trim()
  let fallback: ApprovalUserRef[] | undefined

  for (const row of matrix) {
    if (row.role !== role || row.approvers.length === 0) continue
    const rowDept = row.department.trim()
    if (rowDept === dept) return row.approvers
    if (rowDept === '*' && !fallback) fallback = row.approvers
  }

  return fallback ?? []
}

/**
 * 格式化单条选人规则摘要文案
 */
export function formatAssigneeRuleLabel(rule: ApprovalAssigneeRule): string {
  switch (rule.mode) {
    case 'user':
      return rule.users.map((u) => u.name).join('、') || '未设置审批人'
    case 'role':
      return rule.roles.join('、') || '未设置角色'
    case 'matrix':
      return rule.matrixRole ? `矩阵：${rule.matrixRole}` : '未设置矩阵角色'
    case 'initiatorSelect':
      return '发起人自选'
    case 'formUser':
      return rule.formField ? `表单字段：${rule.formField}` : '未设置表单联系人'
    case 'continuousSupervisor':
      return `连续 ${rule.supervisorLevel} 级主管`
    case 'departmentSupervisor':
      return '部门主管'
    case 'initiator':
      return '发起人'
    default:
      return `${rule.supervisorLevel} 级主管`
  }
}

export function getAssigneeLabel(node: ApprovalNode): string {
  if (node.type === 'cc') {
    return (
      node.config.ccUsers.map((user) => user.name).join('、') || '未设置抄送人'
    )
  }

  const { rules } = node.config.assignee
  if (rules.length === 0) return '未设置审批人'

  const primary = formatAssigneeRuleLabel(rules[0])
  return rules.length > 1 ? `${primary} +${rules.length - 1}规则` : primary
}

function resolveSingleRuleActors(
  rule: ApprovalAssigneeRule,
  input: ApprovalSimulationInput,
  matrix: readonly ApprovalMatrixRow[]
): string[] {
  switch (rule.mode) {
    case 'user':
      return rule.users.map((u) => u.name)
    case 'role':
      return rule.roles.map((r) => `角色[${r}]`)
    case 'matrix': {
      const role = rule.matrixRole.trim()
      if (!role) return []
      const dept = String(
        getSimulationInputValue(
          input,
          rule.matrixDeptField || '__initiatorDept__'
        ) ||
          input.department ||
          ''
      )
      return resolveMatrixApprovers(matrix, dept, role).map(
        (u) => `${u.name}(矩阵:${role})`
      )
    }
    case 'formUser': {
      if (!rule.formField) return []
      const val = getSimulationInputValue(input, rule.formField)
      return val ? [String(val)] : []
    }
    case 'initiator':
      return input.applicant ? [input.applicant] : ['发起人']
    case 'initiatorSelect':
      return ['发起人自选审批人']
    case 'departmentSupervisor':
      return [`${input.department || '所属部门'}主管`]
    case 'continuousSupervisor':
      return [`连续 ${rule.supervisorLevel} 级主管`]
    default:
      return [`第 ${rule.supervisorLevel} 级直属主管`]
  }
}

/**
 * 解析节点实际命中的处理人列表（合并全部选人规则并应用去重策略）
 */
export function resolveNodeAssignees(
  node: ApprovalNode,
  input: ApprovalSimulationInput,
  matrix: readonly ApprovalMatrixRow[] = []
): { actors: string[]; isEmpty: boolean } {
  if (node.type === 'cc') {
    const names = node.config.ccUsers.map((u) => u.name)
    return { actors: names, isEmpty: names.length === 0 }
  }

  const resolved: string[] = []
  for (const rule of node.config.assignee.rules) {
    resolved.push(...resolveSingleRuleActors(rule, input, matrix))
  }

  const finalActors = node.config.assignee.deduplicate
    ? Array.from(new Set(resolved))
    : resolved

  return {
    actors: finalActors,
    isEmpty: finalActors.length === 0,
  }
}
