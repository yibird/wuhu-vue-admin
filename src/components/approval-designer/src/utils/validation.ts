import { SYSTEM_CONDITION_FIELD_KEYS } from '../data'
import type {
  ApprovalNode,
  ApprovalValidationIssue,
  ApprovalWorkflowSchema,
} from '../types'

function createSuccessIssue(): ApprovalValidationIssue {
  return {
    id: 'valid',
    level: 'success',
    title: '流程校验通过',
    description: '节点、审批人、条件组、附加动作与异常策略均已通过校验。',
  }
}

export function validateApprovalWorkflow(
  schema: ApprovalWorkflowSchema,
  nodes: readonly ApprovalNode[]
) {
  const issues: ApprovalValidationIssue[] = []
  const hasStart = nodes.some((node) => node.type === 'start')
  const hasEnd = nodes.some((node) => node.type === 'end')

  if (!hasStart) {
    issues.push({
      id: 'missing-start',
      level: 'error',
      title: '缺少发起节点',
      description: '流程必须包含一个发起节点。',
    })
  }

  if (!hasEnd) {
    issues.push({
      id: 'missing-end',
      level: 'error',
      title: '缺少结束节点',
      description: '流程必须包含结束节点用于归档。',
    })
  }

  const formFieldKeys = new Set(schema.formFields.map((field) => field.key))

  for (const node of nodes) {
    const isApprovalNode = node.type === 'approver' || node.type === 'handler'

    if (isApprovalNode) {
      const { assignee } = node.config
      if (assignee.rules.length === 0) {
        issues.push({
          id: `${node.id}-assignee-empty`,
          level: 'error',
          nodeId: node.id,
          title: `${node.title} 未设置处理人`,
          description: '审批/办理节点至少需要一条有效的选人规则。',
        })
      } else {
        const seenUserIds = new Set<string>()
        let hasDuplicateUser = false

        assignee.rules.forEach((rule, ruleIdx) => {
          const prefix = `${node.id}-rule-${rule.id}`
          if (rule.mode === 'user') {
            if (rule.users.length === 0) {
              issues.push({
                id: `${prefix}-users`,
                level: 'error',
                nodeId: node.id,
                title: `${node.title} 规则 ${ruleIdx + 1} 未指定成员`,
                description: '选人模式为「指定成员」时必须至少选择一名成员。',
              })
            } else {
              for (const user of rule.users) {
                if (seenUserIds.has(user.id)) hasDuplicateUser = true
                seenUserIds.add(user.id)
              }
            }
          } else if (rule.mode === 'role' && rule.roles.length === 0) {
            issues.push({
              id: `${prefix}-roles`,
              level: 'error',
              nodeId: node.id,
              title: `${node.title} 规则 ${ruleIdx + 1} 未指定角色`,
              description: '选人模式为「指定角色」时必须至少选择一个角色。',
            })
          } else if (rule.mode === 'formUser' && !rule.formField) {
            issues.push({
              id: `${prefix}-form-user`,
              level: 'error',
              nodeId: node.id,
              title: `${node.title} 未选择表单联系人字段`,
              description: '处理人规则为「表单联系人」时必须选择一个表单字段。',
            })
          } else if (rule.mode === 'matrix' && !rule.matrixRole.trim()) {
            issues.push({
              id: `${prefix}-matrix-role`,
              level: 'error',
              nodeId: node.id,
              title: `${node.title} 未选择审批矩阵角色`,
              description: '选人模式为「审批矩阵」时必须指定匹配的矩阵角色。',
            })
          }
        })

        if (hasDuplicateUser && !assignee.deduplicate) {
          issues.push({
            id: `${node.id}-duplicate-user`,
            level: 'warning',
            nodeId: node.id,
            title: `${node.title} 存在重复审批人`,
            description: '建议开启「重复审批人自动去重」或移除重复成员。',
          })
        }
      }
    }

    for (const action of node.config.nodeActions) {
      if (!action.enabled) continue
      if (action.type === 'setField' && !action.targetField) {
        issues.push({
          id: `${node.id}-hook-${action.id}-field`,
          level: 'error',
          nodeId: node.id,
          title: `${node.title} 附加动作缺少目标字段`,
          description: `附加动作「${action.name}」为字段赋值类型，请选择目标表单字段。`,
        })
      }
      if (action.type === 'webhook' && !action.webhookUrl?.trim()) {
        issues.push({
          id: `${node.id}-hook-${action.id}-url`,
          level: 'warning',
          nodeId: node.id,
          title: `${node.title} 附加动作缺少 Webhook URL`,
          description: `附加动作「${action.name}」尚未填写回调地址。`,
        })
      }
    }

    if (node.type === 'condition') {
      const branches = node.branches ?? []
      if (!branches.length) {
        issues.push({
          id: `${node.id}-branch`,
          level: 'error',
          nodeId: node.id,
          title: `${node.title} 缺少条件分支`,
          description: '条件节点至少需要一个条件分支和一个默认分支。',
        })
      } else {
        let hasAnyRule = false
        for (const branch of branches) {
          for (const group of branch.conditionGroups) {
            for (const rule of group.rules) {
              hasAnyRule = true
              if (
                !SYSTEM_CONDITION_FIELD_KEYS.has(rule.field) &&
                !formFieldKeys.has(rule.field)
              ) {
                issues.push({
                  id: `${node.id}-${branch.id}-${rule.id}-field`,
                  level: 'error',
                  nodeId: node.id,
                  title: `${node.title} 引用了不存在的表单字段`,
                  description: `条件字段「${rule.label || rule.field}」不在当前表单中，请重新选择。`,
                })
              }
            }
          }
        }
        if (!hasAnyRule) {
          issues.push({
            id: `${node.id}-branch-rule`,
            level: 'error',
            nodeId: node.id,
            title: `${node.title} 缺少条件规则`,
            description: '至少需要一个带条件规则的分支，默认分支用于兜底。',
          })
        }
      }
    }

    if (node.config.timeout.enabled && node.config.timeout.hours <= 0) {
      issues.push({
        id: `${node.id}-timeout`,
        level: 'warning',
        nodeId: node.id,
        title: `${node.title} 超时配置异常`,
        description: '超时时长应大于 0 小时。',
      })
    }
  }

  if (!schema.settings.adminUsers.length) {
    issues.push({
      id: 'missing-admin',
      level: 'warning',
      title: '缺少流程管理员',
      description: '建议设置流程管理员承接空审批人、异常转交和发布治理。',
    })
  }

  return {
    issues: issues.length ? issues : [createSuccessIssue()],
    valid: !issues.some((issue) => issue.level === 'error'),
  }
}
