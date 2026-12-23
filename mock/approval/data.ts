import type {
  ApprovalCategoryResp,
  ApprovalDefinitionResp,
  ApprovalDefinitionVersion,
  ApprovalDefinitionVersionKind,
  ApprovalDelegationResp,
  ApprovalInstanceResp,
  ApprovalInstanceStep,
  ApprovalInterventionReq,
  CreateApprovalDelegationReq,
} from '@/apis'
import type {
  ApprovalNodeConfig,
  ApprovalWorkflowSchema,
} from '@/components/approval-designer'

const NOW = new Date('2026-10-18T09:30:00+08:00')

function isoOffset(days: number, hours = 0) {
  return new Date(
    NOW.getTime() + days * 24 * 60 * 60 * 1000 + hours * 60 * 60 * 1000
  ).toISOString()
}

function createBaseFields(index: number) {
  return {
    dataStatus: true,
    deleted: false,
    version: 1,
    sort: index,
    unionId: 1000 + index,
    createdBy: '管理员',
    updatedBy: '管理员',
    createdAt: isoOffset(-30 + index),
    updatedAt: isoOffset(-index),
    remark: '',
  }
}

function createNodeConfig(
  mode: ApprovalNodeConfig['assignee']['rules'][number]['mode']
): ApprovalNodeConfig {
  return {
    assignee: {
      rules: [
        {
          id: `rule-${mode}`,
          mode,
          users: [],
          roles: mode === 'role' ? ['部门主管'] : [],
          formField: '',
          supervisorLevel: 1,
          matrixRole: '财务初审',
          matrixDeptField: '__initiatorDept__',
        },
      ],
      multiMode: 'sequential',
      percent: 100,
      emptyStrategy: 'admin',
      allowSelfApproval: false,
      deduplicate: true,
      skipAdjacentSameApprover: false,
    },
    actions: [
      'agree',
      'reject',
      'transfer',
      'addSigner',
      'rollback',
      'comment',
    ],
    fieldPermissions: [
      {
        field: 'applicant',
        label: '申请人',
        mode: mode === 'initiator' ? 'editable' : 'readonly',
        required: mode === 'initiator',
      },
      {
        field: 'reason',
        label: '申请事由',
        mode: mode === 'initiator' ? 'editable' : 'readonly',
        required: mode === 'initiator',
      },
      {
        field: 'amount',
        label: '金额',
        mode: mode === 'initiator' ? 'editable' : 'readonly',
        required: false,
      },
    ],
    timeout: {
      enabled: false,
      hours: 24,
      remindEveryHours: 4,
      escalateTo: [],
      autoAction: 'none',
    },
    ccUsers: [],
    messageTemplate: '您有一条审批任务待处理：${workflowName}',
    webhookUrl: '',
    subProcessId: '',
    script: 'return { approved: true }',
    routing: {
      rollbackTarget: 'previous',
      rollbackResubmitMode: 'stepByStep',
      addSignModes: ['before', 'after', 'consult'],
      revokePolicy: 'beforeRead',
      commentRequiredOnApprove: false,
      commentRequiredOnReject: true,
      quickComments: ['同意', '请补充附件后重新提交', '已阅，按制度执行'],
    },
    nodeActions: [],
  }
}

function createSchema(
  name: string,
  description: string
): ApprovalWorkflowSchema {
  return {
    $schema: 'https://wuhu.dev/schemas/approval-workflow/v2.json',
    settings: {
      id: '',
      name,
      group: '默认分组',
      version: '2.0.0',
      state: 'draft',
      description,
      allowRevoke: true,
      allowResubmit: true,
      allowUrge: true,
      enableWatermark: true,
      enableSignature: true,
      notifyChannels: ['站内信'],
      adminUsers: [],
    },
    formFields: [
      { key: 'applicant', label: '申请人', type: 'user', required: true },
      { key: 'reason', label: '申请事由', type: 'text', required: true },
      { key: 'amount', label: '金额', type: 'money', required: false },
    ],
    formSchema: {
      $schema: 'https://wuhu.dev/schemas/approval-form/v2.json',
      version: '2.0.0',
      config: {
        layout: 'horizontal',
        labelWidth: 104,
        labelAlign: 'right',
        size: 'middle',
        gutter: 16,
        colon: true,
        submitText: '提交审批',
        serialNumber: {
          enabled: false,
          prefix: 'APV',
          dateFormat: 'YYYYMM',
          digits: 4,
          resetCycle: 'monthly',
          separator: '-',
        },
      },
      fields: [
        {
          id: 'node_applicant',
          name: 'applicant',
          type: 'user',
          label: '申请人',
          layout: { span: 12 },
          componentProps: { placeholder: '请选择人员', allowClear: true },
          validation: { required: true },
        },
        {
          id: 'node_reason',
          name: 'reason',
          type: 'text',
          label: '申请事由',
          layout: { span: 24 },
          componentProps: { placeholder: '请输入', allowClear: true },
          validation: { required: true },
        },
        {
          id: 'node_amount',
          name: 'amount',
          type: 'money',
          label: '金额',
          layout: { span: 12 },
          componentProps: {
            placeholder: '请输入金额',
            currency: '¥',
            precision: 2,
          },
          validation: { required: false, min: 0 },
        },
      ],
      rules: [],
    },
    extensions: {
      notifications: {
        channels: ['站内信'],
        onSubmit: true,
        onPending: true,
        onApproved: true,
        onRejected: true,
        onCc: true,
        onTimeout: true,
      },
      timeout: {
        enabled: false,
        hours: 24,
        remindEveryHours: 4,
        escalation: 'admin',
      },
      exception: {
        emptyApprover: 'admin',
        duplicateApprover: 'dedupe',
        nodeFailure: 'pause',
      },
      initiation: {
        allowRevoke: true,
        allowResubmit: true,
        maxResubmitCount: 3,
        allowUrge: true,
        allowTerminate: false,
      },
      dataPermission: {
        dataScope: 'self',
        adminUserIds: [],
      },
      automation: [],
      approvalMatrix: [
        {
          id: 'matrix-sales-fin',
          department: '销售一部',
          role: '财务初审',
          approvers: [{ id: 'matrix-u-1', name: '王芳', dept: '财务部' }],
        },
        {
          id: 'matrix-default-fin',
          department: '*',
          role: '财务初审',
          approvers: [{ id: 'matrix-u-1', name: '王芳', dept: '财务部' }],
        },
      ],
    },
    nodes: [
      {
        id: 'start',
        type: 'start',
        title: '发起人提交',
        description: '校验必填字段与发起权限',
        icon: 'i-lucide:play-circle',
        accent: '#1677ff',
        required: true,
        config: createNodeConfig('initiator'),
      },
      {
        id: 'approver',
        type: 'approver',
        title: '直属主管审批',
        description: '由直属主管进行审批',
        icon: 'i-lucide:user-check',
        accent: '#1677ff',
        required: false,
        config: createNodeConfig('supervisor'),
      },
      {
        id: 'end',
        type: 'end',
        title: '流程结束',
        description: '归档审批记录',
        icon: 'i-lucide:check-circle-2',
        accent: '#52c41a',
        required: true,
        config: createNodeConfig('initiator'),
      },
    ],
  }
}

export const categoryDataSource: ApprovalCategoryResp[] = [
  {
    ...createBaseFields(0),
    id: 'cat-hr',
    name: '行政人事',
    code: 'HR',
    description: '请假、加班、入职、转正等审批',
    icon: 'i-lucide:users',
    color: '#1677ff',
    definitionCount: 0,
  },
  {
    ...createBaseFields(1),
    id: 'cat-finance',
    name: '财务报销',
    code: 'FINANCE',
    description: '费用报销、付款、借款等审批',
    icon: 'i-lucide:receipt-text',
    color: '#13c2c2',
    definitionCount: 0,
  },
  {
    ...createBaseFields(2),
    id: 'cat-purchase',
    name: '采购合同',
    code: 'PURCHASE',
    description: '采购申请、合同用印、供应商准入',
    icon: 'i-lucide:shopping-cart',
    color: '#fa8c16',
    definitionCount: 0,
  },
  {
    ...createBaseFields(3),
    id: 'cat-sales',
    name: '销售运营',
    code: 'SALES',
    description: '折扣、合同评审、渠道支持',
    icon: 'i-lucide:briefcase-business',
    color: '#722ed1',
    definitionCount: 0,
  },
  {
    ...createBaseFields(4),
    id: 'cat-rd',
    name: '研发协作',
    code: 'RD',
    description: '发布、变更、资源申请',
    icon: 'i-lucide:code-xml',
    color: '#eb2f96',
    definitionCount: 0,
  },
]

const categoryMap = new Map(categoryDataSource.map((item) => [item.id, item]))

interface DefinitionSeed {
  name: string
  code: string
  categoryId: string
  icon: string
  description: string
  state: ApprovalDefinitionResp['state']
  ownerId: string
  ownerName: string
  nodeCount: number
  instanceCount: number
}

const definitionSeeds: DefinitionSeed[] = [
  {
    name: '费用报销审批',
    code: 'APV-EXPENSE',
    categoryId: 'cat-finance',
    icon: 'i-lucide:receipt-text',
    description: '主管审批 + 金额条件 + 财务复核 + 抄送',
    state: 'published',
    ownerId: '1',
    ownerName: '管理员',
    nodeCount: 6,
    instanceCount: 126,
  },
  {
    name: '请假审批',
    code: 'APV-LEAVE',
    categoryId: 'cat-hr',
    icon: 'i-lucide:calendar-days',
    description: '按请假天数走主管与总监审批',
    state: 'published',
    ownerId: '1',
    ownerName: '管理员',
    nodeCount: 5,
    instanceCount: 98,
  },
  {
    name: '采购申请审批',
    code: 'APV-PURCHASE',
    categoryId: 'cat-purchase',
    icon: 'i-lucide:shopping-cart',
    description: '并行财务与法务评审，调用合同子流程',
    state: 'draft',
    ownerId: '1',
    ownerName: '管理员',
    nodeCount: 7,
    instanceCount: 22,
  },
  {
    name: '合同用印审批',
    code: 'APV-CONTRACT-SEAL',
    categoryId: 'cat-purchase',
    icon: 'i-lucide:stamp',
    description: '合同金额与用印类型双条件分支',
    state: 'published',
    ownerId: '1',
    ownerName: '管理员',
    nodeCount: 8,
    instanceCount: 64,
  },
  {
    name: '销售折扣审批',
    code: 'APV-DISCOUNT',
    categoryId: 'cat-sales',
    icon: 'i-lucide:badge-percent',
    description: '按折扣区间与客户等级分流审批',
    state: 'published',
    ownerId: '1',
    ownerName: '管理员',
    nodeCount: 6,
    instanceCount: 57,
  },
  {
    name: '加班申请',
    code: 'APV-OVERTIME',
    categoryId: 'cat-hr',
    icon: 'i-lucide:clock-3',
    description: '主管审批 + 人事备案',
    state: 'disabled',
    ownerId: '1',
    ownerName: '管理员',
    nodeCount: 4,
    instanceCount: 18,
  },
  {
    name: '供应商准入审批',
    code: 'APV-SUPPLIER',
    categoryId: 'cat-purchase',
    icon: 'i-lucide:building-2',
    description: '资质审核、财务评估与合规复核',
    state: 'draft',
    ownerId: 'u-002',
    ownerName: '李航',
    nodeCount: 7,
    instanceCount: 9,
  },
  {
    name: '版本发布审批',
    code: 'APV-RELEASE',
    categoryId: 'cat-rd',
    icon: 'i-lucide:rocket',
    description: '研发、测试、运维多级会签',
    state: 'published',
    ownerId: 'u-003',
    ownerName: '王珂',
    nodeCount: 6,
    instanceCount: 41,
  },
  {
    name: '用款申请',
    code: 'APV-PAYMENT',
    categoryId: 'cat-finance',
    icon: 'i-lucide:banknote',
    description: '按金额区间与预算科目审批',
    state: 'published',
    ownerId: '1',
    ownerName: '管理员',
    nodeCount: 5,
    instanceCount: 73,
  },
  {
    name: '入职审批',
    code: 'APV-ONBOARD',
    categoryId: 'cat-hr',
    icon: 'i-lucide:user-plus',
    description: '部门、HR、IT 协同办理',
    state: 'published',
    ownerId: '1',
    ownerName: '管理员',
    nodeCount: 6,
    instanceCount: 35,
  },
  {
    name: '服务器资源申请',
    code: 'APV-RESOURCE',
    categoryId: 'cat-rd',
    icon: 'i-lucide:server',
    description: '按资源规格与预算审批',
    state: 'draft',
    ownerId: 'u-005',
    ownerName: '周明',
    nodeCount: 5,
    instanceCount: 12,
  },
  {
    name: '渠道支持申请',
    code: 'APV-CHANNEL',
    categoryId: 'cat-sales',
    icon: 'i-lucide:handshake',
    description: '渠道政策、预算与法务联合审批',
    state: 'published',
    ownerId: '1',
    ownerName: '管理员',
    nodeCount: 7,
    instanceCount: 29,
  },
]

export const definitionDataSource: ApprovalDefinitionResp[] =
  definitionSeeds.map((seed, index) => {
    const schema = createSchema(seed.name, seed.description)
    return {
      ...createBaseFields(index),
      id: `approval-${String(index + 1).padStart(3, '0')}`,
      name: seed.name,
      code: seed.code,
      categoryId: seed.categoryId,
      categoryName: categoryMap.get(seed.categoryId)?.name ?? '未分组',
      icon: seed.icon,
      description: seed.description,
      state: seed.state,
      schema: {
        ...schema,
        settings: {
          ...schema.settings,
          id: `approval-${String(index + 1).padStart(3, '0')}`,
          name: seed.name,
          group: categoryMap.get(seed.categoryId)?.name ?? '未分组',
          state: seed.state === 'published' ? 'published' : 'draft',
          description: seed.description,
        },
      },
      nodeCount: seed.nodeCount,
      instanceCount: seed.instanceCount,
      ownerId: seed.ownerId,
      ownerName: seed.ownerName,
    }
  })

function syncCategoryCounts() {
  categoryDataSource.forEach((category) => {
    category.definitionCount = definitionDataSource.filter(
      (item) => item.categoryId === category.id
    ).length
  })
}

syncCategoryCounts()

const instanceStatuses: ApprovalInstanceResp['status'][] = [
  'running',
  'pending',
  'approved',
  'rejected',
  'timeout',
]

const initiators = [
  { id: 'u-001', name: '张敏', dept: '销售一部' },
  { id: 'u-002', name: '李航', dept: '财务部' },
  { id: 'u-003', name: '王珂', dept: '行政部' },
  { id: 'u-004', name: '赵宁', dept: '总经办' },
  { id: 'u-005', name: '周明', dept: '人力资源' },
]

function createSteps(
  definitionName: string,
  status: ApprovalInstanceResp['status']
): ApprovalInstanceStep[] {
  const stepStatus: ApprovalInstanceStep['status'] =
    status === 'approved'
      ? 'approved'
      : status === 'rejected'
        ? 'rejected'
        : status === 'pending' || status === 'running'
          ? 'pending'
          : 'skipped'

  return [
    {
      id: 'step-start',
      nodeName: '发起人提交',
      approverName: '张敏',
      status: 'approved',
      comment: '提交审批',
      handledAt: isoOffset(-3),
    },
    {
      id: 'step-approver',
      nodeName: '直属主管审批',
      approverName: '王珂',
      status: stepStatus,
      comment:
        stepStatus === 'pending'
          ? '等待处理'
          : stepStatus === 'approved'
            ? '同意'
            : stepStatus === 'rejected'
              ? '不符合要求'
              : '超时未处理',
      handledAt: stepStatus === 'pending' ? undefined : isoOffset(-2, 4),
    },
    {
      id: 'step-end',
      nodeName: `${definitionName}归档`,
      approverName: '系统',
      status: status === 'approved' ? 'approved' : 'pending',
      comment: status === 'approved' ? '流程完成' : '流程未完成',
      handledAt: status === 'approved' ? isoOffset(-2) : undefined,
    },
  ]
}

export const instanceDataSource: ApprovalInstanceResp[] =
  definitionDataSource.flatMap((definition, definitionIndex) =>
    Array.from({ length: 3 }, (_, offset) => {
      const index = definitionIndex * 3 + offset
      const status =
        instanceStatuses[index % instanceStatuses.length] ?? 'running'
      const initiator = initiators[index % initiators.length]
      const startedAt = isoOffset(-(index + 2), index % 12)
      const finished = status === 'approved' || status === 'rejected'
      const durationMs = (12 + (index % 36)) * 60 * 60 * 1000

      return {
        ...createBaseFields(index),
        id: `instance-${String(index + 1).padStart(3, '0')}`,
        definitionId: definition.id,
        definitionName: definition.name,
        title: `${definition.name} - ${initiator.name}`,
        initiatorId: initiator.id,
        initiatorName: initiator.name,
        deptName: initiator.dept,
        status,
        currentNode:
          status === 'running' || status === 'pending'
            ? '直属主管审批'
            : undefined,
        progress:
          status === 'approved'
            ? 100
            : status === 'rejected'
              ? 60
              : status === 'timeout'
                ? 45
                : 35,
        startedAt,
        finishedAt: finished ? isoOffset(-(index + 1), 6) : undefined,
        durationMs: finished ? durationMs : undefined,
        steps: createSteps(definition.name, status),
      } satisfies ApprovalInstanceResp
    })
  )

export function findCategory(id: string) {
  return categoryDataSource.find((item) => item.id === id)
}

export function findDefinition(id: string) {
  return definitionDataSource.find((item) => item.id === id)
}

export function appendDefinition(
  input: Partial<ApprovalDefinitionResp> & {
    recordVersion?: boolean
    versionRemark?: string
  }
): ApprovalDefinitionResp {
  const index = definitionDataSource.length
  const category = findCategory(input.categoryId ?? '')
  const definition: ApprovalDefinitionResp = {
    ...createBaseFields(index),
    id: `approval-${Date.now().toString(36)}`,
    name: input.name ?? '未命名审批流',
    code: input.code ?? `APV-${String(index + 1).padStart(3, '0')}`,
    categoryId: input.categoryId ?? 'cat-hr',
    categoryName: category?.name ?? '未分组',
    icon: input.icon ?? 'i-lucide:workflow',
    description: input.description ?? '',
    state: input.state ?? 'draft',
    schema: input.schema ?? createSchema('未命名审批流', ''),
    nodeCount: input.nodeCount ?? 3,
    instanceCount: 0,
    ownerId: input.ownerId ?? '1',
    ownerName: input.ownerName ?? '管理员',
  }
  definition.schema = {
    ...definition.schema,
    settings: {
      ...definition.schema.settings,
      id: definition.id,
      name: definition.name,
      group: definition.categoryName,
      state: definition.state === 'published' ? 'published' : 'draft',
      description: definition.description ?? '',
    },
  }
  definitionDataSource.unshift(definition)
  if (input.recordVersion !== false) {
    recordDefinitionVersion(definition, {
      kind: definition.state === 'published' ? 'published' : 'draft',
      remark: input.versionRemark ?? '保存草稿',
      operatorName: definition.ownerName,
    })
  }
  syncCategoryCounts()
  return definition
}

export function updateDefinition(
  input: Partial<ApprovalDefinitionResp> & {
    id: string
    recordVersion?: boolean
    versionRemark?: string
  }
) {
  const current = findDefinition(input.id)
  if (!current) return undefined

  ensureSeededVersions(current)
  const { recordVersion = true, versionRemark, ...rest } = input
  const category = rest.categoryId ? findCategory(rest.categoryId) : undefined
  Object.assign(current, rest, {
    categoryName: category?.name ?? current.categoryName,
    updatedAt: new Date().toISOString(),
    nodeCount: rest.schema ? countSchemaNodes(rest.schema) : current.nodeCount,
  })
  current.schema = {
    ...current.schema,
    settings: {
      ...current.schema.settings,
      id: current.id,
      name: current.name,
      group: current.categoryName,
      state: current.state === 'published' ? 'published' : 'draft',
      description: current.description ?? '',
    },
  }
  if (recordVersion) {
    recordDefinitionVersion(current, {
      kind: 'draft',
      remark: versionRemark ?? '保存草稿',
      operatorName: rest.ownerName ?? current.ownerName,
    })
  }
  syncCategoryCounts()
  return current
}

export function publishDefinition(
  id: string,
  options?: { version?: string; remark?: string; operatorName?: string }
) {
  const current = findDefinition(id)
  if (!current) return undefined
  ensureSeededVersions(current)
  const nextVersion =
    options?.version?.trim() || current.schema.settings.version || '1.0.0'
  current.state = 'published'
  current.schema = {
    ...current.schema,
    settings: {
      ...current.schema.settings,
      state: 'published',
      version: nextVersion,
    },
  }
  current.updatedAt = new Date().toISOString()
  recordDefinitionVersion(current, {
    kind: 'published',
    version: nextVersion,
    remark: options?.remark?.trim() || '发布新版本',
    operatorName: options?.operatorName ?? current.ownerName,
  })
  return current
}

export function duplicateDefinition(id: string) {
  const source = findDefinition(id)
  if (!source) return undefined
  return appendDefinition({
    ...source,
    name: `${source.name} - 副本`,
    state: 'draft',
    instanceCount: 0,
  })
}

export function deleteDefinitions(ids: string[]) {
  for (let index = definitionDataSource.length - 1; index >= 0; index -= 1) {
    if (ids.includes(definitionDataSource[index].id)) {
      versionStore.delete(definitionDataSource[index].id)
      definitionDataSource.splice(index, 1)
    }
  }
  syncCategoryCounts()
}

const versionStore = new Map<string, ApprovalDefinitionVersion[]>()

function ensureSeededVersions(definition: ApprovalDefinitionResp) {
  let list = versionStore.get(definition.id)
  if (!list) {
    list = [
      {
        id: `ver_${definition.id}_init`,
        version: definition.schema.settings.version || 'v1',
        kind: definition.state === 'published' ? 'published' : 'draft',
        remark: definition.state === 'published' ? '初始发布版本' : '初始草稿',
        categoryId: definition.categoryId,
        operatorName: definition.ownerName,
        savedAt: definition.updatedAt ?? new Date().toISOString(),
        schema: structuredClone(definition.schema),
      },
    ]
    versionStore.set(definition.id, list)
  }
  return list
}

function recordDefinitionVersion(
  definition: ApprovalDefinitionResp,
  options: {
    kind: ApprovalDefinitionVersionKind
    version?: string
    remark?: string
    operatorName?: string
  }
) {
  const list = versionStore.get(definition.id) ?? []
  const seq = list.length + 1
  const versionLabel = options.version?.trim() || `v${seq}`
  const snapshot: ApprovalDefinitionVersion = {
    id: `ver_${definition.id}_${Date.now().toString(36)}_${seq}`,
    version: versionLabel,
    kind: options.kind,
    remark: options.remark,
    categoryId: definition.categoryId,
    operatorName: options.operatorName ?? definition.ownerName,
    savedAt: new Date().toISOString(),
    schema: structuredClone(definition.schema),
  }
  const next = [snapshot, ...list].slice(0, 50)
  versionStore.set(definition.id, next)
  return snapshot
}

export function getDefinitionVersions(id: string): ApprovalDefinitionVersion[] {
  const definition = findDefinition(id)
  if (!definition) return []
  return ensureSeededVersions(definition).map((item) => ({
    ...item,
    schema: structuredClone(item.schema),
  }))
}

function countSchemaNodes(schema: ApprovalWorkflowSchema): number {
  let count = 0
  const walk = (nodes: ApprovalWorkflowSchema['nodes']) => {
    nodes.forEach((node) => {
      count += 1
      node.children?.forEach((child) => walk([child]))
      node.branches?.forEach((branch) => walk(branch.nodes))
    })
  }
  walk(schema.nodes)
  return count
}

interface CreateCategoryInput {
  name: string
  code?: string
  description?: string
  icon?: string
  color?: string
  sort?: number
}

export function appendCategory(input: CreateCategoryInput) {
  const index = categoryDataSource.length
  const category: ApprovalCategoryResp = {
    ...createBaseFields(index),
    id: `cat-${Date.now().toString(36)}`,
    name: input.name,
    code: input.code ?? `CAT-${String(index + 1).padStart(2, '0')}`,
    description: input.description ?? '',
    icon: input.icon ?? 'i-lucide:folder',
    color: input.color ?? '#1677ff',
    sort: input.sort ?? index,
    definitionCount: 0,
  }
  categoryDataSource.push(category)
  return category
}

export function updateCategory(
  input: Partial<ApprovalCategoryResp> & { id: string }
) {
  const current = findCategory(input.id)
  if (!current) return undefined
  Object.assign(current, input, { updatedAt: new Date().toISOString() })
  definitionDataSource
    .filter((item) => item.categoryId === current.id)
    .forEach((item) => {
      item.categoryName = current.name
    })
  return current
}

export function deleteCategories(ids: string[]) {
  for (let index = categoryDataSource.length - 1; index >= 0; index -= 1) {
    if (ids.includes(categoryDataSource[index].id)) {
      categoryDataSource.splice(index, 1)
    }
  }
}

export function findInstance(id: string) {
  return instanceDataSource.find((item) => item.id === id)
}

export function interveneInstance(
  req: ApprovalInterventionReq
): ApprovalInstanceResp | undefined {
  const instance = findInstance(req.instanceId)
  if (!instance) return undefined

  const now = new Date().toISOString()
  const operator = req.operatorName?.trim() || '系统管理员'
  const reason = req.reason.trim() || '管理员流程干预'

  if (req.action === 'reassign') {
    const nextApprover = req.targetApproverName?.trim() || '管理员'
    const pendingStep = [...instance.steps]
      .reverse()
      .find((step) => step.status === 'pending')
    if (pendingStep) {
      pendingStep.approverName = nextApprover
      pendingStep.comment = `[管理员干预] ${operator} 将处理人调整为 ${nextApprover}：${reason}`
    } else {
      instance.steps.push({
        id: `step-int-${Date.now().toString(36)}`,
        nodeName: instance.currentNode || '当前审批节点',
        approverName: nextApprover,
        status: 'pending',
        comment: `[管理员干预] ${operator} 转派至 ${nextApprover}：${reason}`,
      })
    }
    if (instance.status === 'timeout') {
      instance.status = 'running'
    }
  } else if (req.action === 'jump') {
    const nextNode = req.targetNodeName?.trim() || '财务复核'
    for (const step of instance.steps) {
      if (step.status === 'pending') {
        step.status = 'skipped'
        step.handledAt = now
        step.comment = `[管理员强跳] 由 ${operator} 跳过：${reason}`
      }
    }
    instance.currentNode = nextNode
    instance.status = 'pending'
    instance.progress = Math.min(90, Math.max(instance.progress + 20, 60))
    instance.steps.push({
      id: `step-int-${Date.now().toString(36)}`,
      nodeName: nextNode,
      approverName: req.targetApproverName?.trim() || '待认领',
      status: 'pending',
      comment: `[管理员强跳] 由 ${operator} 跳转至此节点：${reason}`,
    })
  } else if (req.action === 'forceApprove') {
    for (const step of instance.steps) {
      if (step.status === 'pending') {
        step.status = 'approved'
        step.handledAt = now
        step.comment = `[管理员强制归档] ${operator}：${reason}`
      }
    }
    instance.status = 'approved'
    instance.currentNode = '已归档'
    instance.progress = 100
    instance.finishedAt = now
    instance.durationMs = Math.max(
      60_000,
      Date.now() - new Date(instance.startedAt).getTime()
    )
  } else if (req.action === 'terminate') {
    for (const step of instance.steps) {
      if (step.status === 'pending') {
        step.status = 'rejected'
        step.handledAt = now
        step.comment = `[管理员强制终止] ${operator}：${reason}`
      }
    }
    instance.status = 'terminated'
    instance.currentNode = '已终止'
    instance.finishedAt = now
    instance.durationMs = Math.max(
      60_000,
      Date.now() - new Date(instance.startedAt).getTime()
    )
  }

  return instance
}

export const delegationDataSource: ApprovalDelegationResp[] = [
  {
    id: 'del-001',
    delegatorName: '王芳',
    delegateeName: '李明',
    definitionId: 'all',
    definitionName: '全部审批流',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    reason: '季度华东区财务巡检出差，审批事务暂由李明代理',
    enabled: true,
    createdAt: isoOffset(-5),
  },
  {
    id: 'del-002',
    delegatorName: '张敏',
    delegateeName: '陈涛',
    definitionId: definitionDataSource[0]?.id ?? 'all',
    definitionName: definitionDataSource[0]?.name ?? '费用报销审批',
    startDate: '2026-12-08',
    endDate: '2026-12-15',
    reason: '年假休假期间委托代理报销审批',
    enabled: true,
    createdAt: isoOffset(-2),
  },
]

export function appendDelegation(
  input: CreateApprovalDelegationReq
): ApprovalDelegationResp {
  const item: ApprovalDelegationResp = {
    id: `del-${Date.now().toString(36)}`,
    delegatorName: input.delegatorName.trim(),
    delegateeName: input.delegateeName.trim(),
    definitionId: input.definitionId || 'all',
    definitionName: input.definitionName || '全部审批流',
    startDate: input.startDate,
    endDate: input.endDate,
    reason: input.reason?.trim() || '',
    enabled: true,
    createdAt: new Date().toISOString(),
  }
  delegationDataSource.unshift(item)
  return item
}

export function toggleDelegation(id: string, enabled: boolean) {
  const target = delegationDataSource.find((item) => item.id === id)
  if (!target) return undefined
  target.enabled = enabled
  return target
}

export function deleteDelegation(id: string) {
  const idx = delegationDataSource.findIndex((item) => item.id === id)
  if (idx === -1) return false
  delegationDataSource.splice(idx, 1)
  return true
}
