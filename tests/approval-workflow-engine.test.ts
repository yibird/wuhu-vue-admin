import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createApprovalNode,
  createAssigneeRule,
  createDefaultApprovalMatrix,
  createEmptyApprovalSchema,
  formatSerialNumberPreview,
} from '../src/components/approval-designer/src/data.ts'
import {
  resolveMatrixApprovers,
  resolveNodeAssignees,
} from '../src/components/approval-designer/src/utils/assignee.ts'
import {
  branchMatches,
  createSimulationSteps,
} from '../src/components/approval-designer/src/utils/simulation.ts'
import { validateApprovalWorkflow } from '../src/components/approval-designer/src/utils/validation.ts'
import {
  collectNodes,
  duplicateNodeTree,
  updateNodeTree,
} from '../src/components/approval-designer/src/utils/node-tree.ts'
import type {
  ApprovalBranch,
  ApprovalNode,
  ApprovalSimulationInput,
} from '../src/components/approval-designer/src/types.ts'

test('formatSerialNumberPreview: formats prefix, date segment, separator, and zero-padded sequence', () => {
  const fixedDate = new Date('2026-12-09T10:00:00+08:00')
  assert.equal(
    formatSerialNumberPreview(
      {
        enabled: true,
        prefix: 'bx',
        dateFormat: 'YYYYMM',
        digits: 4,
        resetCycle: 'monthly',
        separator: '-',
      },
      7,
      fixedDate
    ),
    'BX-202612-0007'
  )

  assert.equal(
    formatSerialNumberPreview(
      {
        enabled: true,
        prefix: 'CG',
        dateFormat: 'YYYYMMDD',
        digits: 5,
        resetCycle: 'daily',
        separator: '/',
      },
      123,
      fixedDate
    ),
    'CG/20261209/00123'
  )

  assert.equal(
    formatSerialNumberPreview(
      {
        enabled: true,
        prefix: 'QJ',
        dateFormat: 'none',
        digits: 3,
        resetCycle: 'never',
        separator: '',
      },
      9,
      fixedDate
    ),
    'QJ009'
  )
})

test('resolveMatrixApprovers & resolveNodeAssignees: exact dept match, wildcard fallback, and unified multi-rule union', () => {
  const matrix = createDefaultApprovalMatrix()

  const salesVp = resolveMatrixApprovers(matrix, '销售一部', '分管副总')
  assert.deepEqual(
    salesVp.map((u) => u.name),
    ['李明']
  )

  // 未精确配置的部门应回退到 '*' 全局兜底行
  const fallbackFin = resolveMatrixApprovers(matrix, '市场部', '财务初审')
  assert.deepEqual(
    fallbackFin.map((u) => u.name),
    ['王芳']
  )

  const node = createApprovalNode('approver', '联合复核')
  node.config.assignee.rules = [
    createAssigneeRule('matrix', {
      id: 'rule-1',
      matrixRole: '财务初审',
      matrixDeptField: '__initiatorDept__',
    }),
    createAssigneeRule('matrix', {
      id: 'rule-2',
      matrixRole: '法务复核',
      matrixDeptField: '__initiatorDept__',
    }),
    createAssigneeRule('user', {
      id: 'rule-3',
      users: [{ id: 'u-boss', name: '张总', dept: '总经办' }],
    }),
  ]

  const input: ApprovalSimulationInput = {
    applicant: '赵敏',
    department: '市场部',
    initiatorRole: '普通员工',
    formValues: { amount: 12000 },
  }

  const resolved = resolveNodeAssignees(node, input, matrix)
  assert.equal(resolved.isEmpty, false)
  assert.deepEqual(resolved.actors, [
    '王芳(矩阵:财务初审)',
    '周宁(矩阵:法务复核)',
    '张总',
  ])
})

test('branchMatches: evaluates v2 nested AND/OR conditionGroups, in operator, and initiator system fields', () => {
  const branch: ApprovalBranch = {
    id: 'b-high',
    title: '高额或管理层特批',
    priority: 1,
    conditionGroups: [
      {
        id: 'g1',
        logic: 'and',
        rules: [
          {
            id: 'r1',
            field: 'amount',
            label: '报销金额',
            operator: 'gte',
            value: '5000',
          },
          {
            id: 'r2',
            field: '__initiatorDept__',
            label: '发起人部门（系统）',
            operator: 'in',
            value: '销售一部,市场部',
          },
        ],
      },
      {
        id: 'g2',
        logic: 'and',
        rules: [
          {
            id: 'r3',
            field: '__initiatorRole__',
            label: '发起人角色（系统）',
            operator: 'eq',
            value: '分管副总',
          },
        ],
      },
    ],
    nodes: [],
  }

  assert.equal(
    branchMatches(branch, {
      applicant: '张敏',
      department: '销售一部',
      initiatorRole: '普通员工',
      formValues: { amount: 8000 },
    }),
    true
  )

  assert.equal(
    branchMatches(branch, {
      applicant: '张敏',
      department: '研发部',
      initiatorRole: '普通员工',
      formValues: { amount: 8000 },
    }),
    false
  )

  assert.equal(
    branchMatches(branch, {
      applicant: '李明',
      department: '研发部',
      initiatorRole: '分管副总',
      formValues: { amount: 200 },
    }),
    true
  )
})

test('createSimulationSteps: skips adjacent same approver and propagates setField node actions to downstream conditions', () => {
  const start = createApprovalNode('start', '发起')
  start.id = 'start'
  start.config.nodeActions = [
    {
      id: 'act-1',
      name: '自动标记复核状态',
      timing: 'afterSubmit',
      type: 'setField',
      enabled: true,
      targetField: 'auditTag',
      valueExpr: 'VIP-${currentUser}',
    },
  ]

  const firstApprove = createApprovalNode('approver', '初审')
  firstApprove.id = 'apv-1'
  firstApprove.config.assignee.rules = [
    createAssigneeRule('user', {
      users: [{ id: 'u1', name: '王芳', dept: '财务' }],
    }),
  ]

  const secondApprove = createApprovalNode('approver', '复审')
  secondApprove.id = 'apv-2'
  secondApprove.config.assignee.rules = [
    createAssigneeRule('user', {
      users: [{ id: 'u1', name: '王芳', dept: '财务' }],
    }),
  ]
  secondApprove.config.assignee.skipAdjacentSameApprover = true

  const vipEndApprove = createApprovalNode('approver', 'VIP 专审')
  vipEndApprove.id = 'apv-vip'
  vipEndApprove.config.assignee.rules = [
    createAssigneeRule('user', {
      users: [{ id: 'u2', name: '李明', dept: '总经办' }],
    }),
  ]

  const cond: ApprovalNode = {
    ...createApprovalNode('condition', '审核标签分流'),
    id: 'cond-1',
    branches: [
      {
        id: 'branch-vip',
        title: 'VIP 分支',
        priority: 1,
        conditionGroups: [
          {
            id: 'g-vip',
            logic: 'and',
            rules: [
              {
                id: 'r-vip',
                field: 'auditTag',
                label: '审核标签',
                operator: 'contains',
                value: 'VIP-张敏',
              },
            ],
          },
        ],
        nodes: [vipEndApprove],
      },
      {
        id: 'branch-default',
        title: '默认分支',
        priority: 2,
        conditionGroups: [],
        nodes: [],
      },
    ],
  }

  const end = createApprovalNode('end', '结束')
  end.id = 'end'

  const steps = createSimulationSteps(
    [start, firstApprove, secondApprove, cond, end],
    {
      applicant: '张敏',
      department: '销售一部',
      initiatorRole: '普通员工',
      formValues: { amount: 1000 },
    },
    createDefaultApprovalMatrix()
  )

  assert.equal(steps[0].actionsTriggered?.length, 1)
  assert.match(steps[0].actionsTriggered?.[0] ?? '', /auditTag = VIP-张敏/)
  assert.equal(steps[1].status, 'passed')
  assert.equal(steps[2].status, 'skipped')
  assert.equal(steps[3].branchId, 'branch-vip')
  assert.equal(steps[4].nodeId, 'apv-vip')
})

test('validateApprovalWorkflow: validates all stacked assignee rules, system fields, and hook actions', () => {
  const schema = createEmptyApprovalSchema()
  const condNode = createApprovalNode('condition', '部门分流')
  condNode.branches = [
    {
      id: 'b1',
      title: '销售部',
      priority: 1,
      conditionGroups: [
        {
          id: 'g1',
          logic: 'and',
          rules: [
            {
              id: 'r1',
              field: '__initiatorDept__',
              label: '发起人部门（系统）',
              operator: 'eq',
              value: '销售一部',
            },
          ],
        },
      ],
      nodes: [],
    },
  ]

  const badApprover = createApprovalNode('approver', '多规则节点')
  badApprover.config.assignee.rules = [
    createAssigneeRule('user', {
      id: 'rule-ok',
      users: [{ id: 'u1', name: '王芳' }],
    }),
    // 第二条叠加规则缺少矩阵角色，应被校验拦截
    createAssigneeRule('matrix', {
      id: 'rule-bad-matrix',
      matrixRole: '',
    }),
  ]
  badApprover.config.nodeActions = [
    {
      id: 'h1',
      name: '空目标赋值',
      timing: 'afterSubmit',
      type: 'setField',
      enabled: true,
      targetField: '',
      valueExpr: 'done',
    },
  ]

  schema.nodes = [schema.nodes[0], condNode, badApprover, schema.nodes[2]]
  const result = validateApprovalWorkflow(schema, collectNodes(schema.nodes))

  assert.equal(result.valid, false)
  assert.equal(
    result.issues.some((i) => i.title.includes('引用了不存在的表单字段')),
    false
  )
  assert.equal(
    result.issues.some((i) => i.title.includes('未选择审批矩阵角色')),
    true
  )
  assert.equal(
    result.issues.some((i) => i.title.includes('附加动作缺少目标字段')),
    true
  )
})

test('node-tree: updateNodeTree preserves structural sharing and duplicateNodeTree renews all nested v2 IDs', () => {
  const schema = createEmptyApprovalSchema()
  const branchChild = createApprovalNode('approver', '分支审批')
  const condNode: ApprovalNode = {
    ...createApprovalNode('condition', '条件网关'),
    id: 'cond-share',
    branches: [
      {
        id: 'br-1',
        title: '分支 1',
        priority: 1,
        conditionGroups: [
          {
            id: 'grp-1',
            logic: 'and',
            rules: [
              {
                id: 'rule-1',
                field: 'amount',
                label: '金额',
                operator: 'gt',
                value: '100',
              },
            ],
          },
        ],
        nodes: [branchChild],
      },
      {
        id: 'br-2',
        title: '默认分支',
        priority: 2,
        conditionGroups: [],
        nodes: [],
      },
    ],
  }
  const tree = [schema.nodes[0], condNode, schema.nodes[2]]

  const updated = updateNodeTree(tree, branchChild.id, (n) => ({
    ...n,
    title: '分支审批-新',
  }))

  // 未修改的顶层节点与未修改的兄弟分支保持引用完全一致
  assert.equal(updated[0], tree[0])
  assert.equal(updated[2], tree[2])
  assert.equal(updated[1].branches?.[1], condNode.branches?.[1])
  assert.notEqual(updated[1].branches?.[0], condNode.branches?.[0])

  // 复制条件节点应刷新所有嵌套 branch / group / rule / assignee rule ID
  const dup = duplicateNodeTree(condNode)
  assert.notEqual(dup.id, condNode.id)
  assert.notEqual(dup.branches?.[0].id, 'br-1')
  assert.notEqual(dup.branches?.[0].conditionGroups[0].id, 'grp-1')
  assert.notEqual(dup.branches?.[0].conditionGroups[0].rules[0].id, 'rule-1')
  assert.notEqual(
    dup.branches?.[0].nodes[0].config.assignee.rules[0].id,
    branchChild.config.assignee.rules[0].id
  )
})
