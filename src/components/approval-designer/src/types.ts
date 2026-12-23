export type ApprovalNodeType =
  | 'start'
  | 'approver'
  | 'handler'
  | 'cc'
  | 'condition'
  | 'parallel'
  | 'subProcess'
  | 'data'
  | 'script'
  | 'message'
  | 'end'

export type ApprovalAssigneeMode =
  | 'initiator'
  | 'initiatorSelect'
  | 'supervisor'
  | 'departmentSupervisor'
  | 'role'
  | 'user'
  | 'formUser'
  | 'continuousSupervisor'
  | 'matrix'

export type ApprovalMultiMode =
  | 'sequential'
  | 'parallelAll'
  | 'parallelAny'
  | 'percent'
export type EmptyApproverStrategy = 'autoPass' | 'admin' | 'error'
export type FieldPermissionMode = 'readonly' | 'editable' | 'hidden'
export type ConditionOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'contains'
  | 'between'
  | 'in'
  | 'notIn'
  | 'empty'
  | 'notEmpty'
export type ApprovalActionKey =
  | 'agree'
  | 'reject'
  | 'transfer'
  | 'addSigner'
  | 'rollback'
  | 'comment'
export type ApprovalValidationLevel = 'error' | 'warning' | 'success'
export type ApprovalPublishState = 'draft' | 'testing' | 'published'

/**
 * 退回目标策略
 */
export type ApprovalRollbackTarget = 'start' | 'previous' | 'any'

/**
 * 退回重新提交后的流转方式
 */
export type ApprovalRollbackResubmitMode = 'stepByStep' | 'directToRejector'

/**
 * 加签细分模式（前加签 / 后加签 / 意见征询）
 */
export type ApprovalAddSignMode = 'before' | 'after' | 'consult'

/**
 * 节点撤回条件策略
 */
export type ApprovalRevokePolicy = 'none' | 'beforeRead' | 'beforeSubmit'

/**
 * 审批节点精细化流转与批示策略
 */
export interface ApprovalNodeRoutingPolicy {
  /**
   * @desc 允许退回的目标节点范围
   * @default 'previous'
   */
  rollbackTarget: ApprovalRollbackTarget
  /**
   * @desc 退回后再次提交的流转方式
   * @default 'stepByStep'
   */
  rollbackResubmitMode: ApprovalRollbackResubmitMode
  /**
   * @desc 允许使用的加签模式集合
   */
  addSignModes: ApprovalAddSignMode[]
  /**
   * @desc 节点提交后撤回规则
   * @default 'beforeRead'
   */
  revokePolicy: ApprovalRevokePolicy
  /**
   * @desc 同意操作时是否必填审批意见
   * @default false
   */
  commentRequiredOnApprove: boolean
  /**
   * @desc 拒绝或退回时是否必填审批意见
   * @default true
   */
  commentRequiredOnReject: boolean
  /**
   * @desc 节点常用批示语
   */
  quickComments: string[]
}

/**
 * 明细子表节点级行操作权限
 */
export interface ApprovalSubformPermission {
  /**
   * @desc 是否允许新增明细行
   * @default true
   */
  allowAdd: boolean
  /**
   * @desc 是否允许删除明细行
   * @default true
   */
  allowDelete: boolean
  /**
   * @desc 提交时是否至少包含一行有效明细
   * @default false
   */
  requireAtLeastOne: boolean
}

export interface ApprovalUserRef {
  id: string
  name: string
  avatar?: string
  dept?: string
}

export interface ApprovalFieldPermission {
  field: string
  label: string
  mode: FieldPermissionMode
  /**
   * @desc 节点级字段必填覆盖
   */
  required: boolean
  /**
   * @desc 当字段为明细子表时的行操作权限
   */
  subform?: ApprovalSubformPermission
}

export interface ApprovalConditionRule {
  id: string
  field: string
  label: string
  operator: ConditionOperator
  value: string
  secondValue?: string
}

/**
 * 条件分支中的条件组（组内按 logic 组合，组间按 OR 组合）
 */
export interface ApprovalConditionGroup {
  /**
   * @desc 条件组唯一标识
   */
  id: string
  /**
   * @desc 组内逻辑关系
   * @default 'and'
   */
  logic: 'and' | 'or'
  /**
   * @desc 组内条件规则列表
   */
  rules: ApprovalConditionRule[]
}

/**
 * 节点选人规则（多条规则取并集生效）
 */
export interface ApprovalAssigneeRule {
  /**
   * @desc 规则唯一标识
   */
  id: string
  /**
   * @desc 选人模式
   */
  mode: ApprovalAssigneeMode
  /**
   * @desc 指定成员列表（mode 为 user 时使用）
   */
  users: ApprovalUserRef[]
  /**
   * @desc 指定角色列表（mode 为 role 时使用）
   */
  roles: string[]
  /**
   * @desc 表单人员字段名（mode 为 formUser 时使用）
   */
  formField: string
  /**
   * @desc 主管层级（mode 为 supervisor / continuousSupervisor 时使用）
   */
  supervisorLevel: number
  /**
   * @desc 审批矩阵角色名（mode 为 matrix 时使用）
   */
  matrixRole: string
  /**
   * @desc 审批矩阵部门来源（__initiatorDept__ 或表单部门字段 key）
   */
  matrixDeptField: string
}

/**
 * 审批矩阵映射行（部门 × 矩阵角色 → 审批人）
 */
export interface ApprovalMatrixRow {
  /**
   * @desc 矩阵行唯一标识
   */
  id: string
  /**
   * @desc 匹配部门名称（支持 '*' 作为全局兜底）
   */
  department: string
  /**
   * @desc 矩阵角色名称（如 财务初审、分管副总、法务复核）
   */
  role: string
  /**
   * @desc 命中的审批人列表
   */
  approvers: ApprovalUserRef[]
}

/**
 * 节点附加动作触发时机
 */
export type ApprovalNodeActionTiming = 'beforeEnter' | 'afterSubmit'

/**
 * 节点附加动作类型
 */
export type ApprovalNodeHookActionType = 'setField' | 'webhook' | 'notify'

/**
 * 节点前 / 节点后附加动作
 */
export interface ApprovalNodeHookAction {
  /**
   * @desc 动作唯一标识
   */
  id: string
  /**
   * @desc 动作名称
   */
  name: string
  /**
   * @desc 触发时机（进入节点前 / 节点提交后）
   */
  timing: ApprovalNodeActionTiming
  /**
   * @desc 动作类型
   */
  type: ApprovalNodeHookActionType
  /**
   * @desc 是否启用
   */
  enabled: boolean
  /**
   * @desc 字段赋值目标字段名（type 为 setField 时使用）
   */
  targetField?: string
  /**
   * @desc 赋值表达式或常量（支持 ${currentUser}、${currentDate}、${nodeTitle}）
   */
  valueExpr?: string
  /**
   * @desc 回调接口 URL（type 为 webhook 时使用）
   */
  webhookUrl?: string
  /**
   * @desc 通知文案模板（type 为 notify 时使用）
   */
  notifyContent?: string
}

export interface ApprovalTimeoutRule {
  enabled: boolean
  hours: number
  remindEveryHours: number
  escalateTo: ApprovalUserRef[]
  autoAction: 'none' | 'autoPass' | 'autoReject' | 'transferAdmin'
}

export interface ApprovalAssigneeConfig {
  /**
   * @desc 选人规则列表（多条规则取并集生效，至少包含一条规则）
   */
  rules: ApprovalAssigneeRule[]
  multiMode: ApprovalMultiMode
  percent: number
  emptyStrategy: EmptyApproverStrategy
  allowSelfApproval: boolean
  deduplicate: boolean
  /**
   * @desc 相邻审批节点同一审批人自动跳过
   * @default false
   */
  skipAdjacentSameApprover: boolean
}

export interface ApprovalNodeConfig {
  assignee: ApprovalAssigneeConfig
  actions: ApprovalActionKey[]
  fieldPermissions: ApprovalFieldPermission[]
  timeout: ApprovalTimeoutRule
  ccUsers: ApprovalUserRef[]
  messageTemplate: string
  webhookUrl: string
  subProcessId: string
  script: string
  /**
   * @desc 精细化流转策略（退回、加签、撤回、批示意见约束）
   */
  routing: ApprovalNodeRoutingPolicy
  /**
   * @desc 节点前 / 节点后附加动作列表
   */
  nodeActions: ApprovalNodeHookAction[]
}

export interface ApprovalNode {
  id: string
  type: ApprovalNodeType
  title: string
  description: string
  icon: string
  accent: string
  required: boolean
  config: ApprovalNodeConfig
  children?: ApprovalNode[]
  branches?: ApprovalBranch[]
}

export interface ApprovalBranch {
  id: string
  title: string
  priority: number
  /**
   * @desc 嵌套条件组列表（组间 OR，组内按 group.logic 组合；空数组表示默认兜底分支）
   */
  conditionGroups: ApprovalConditionGroup[]
  nodes: ApprovalNode[]
}

export type ApprovalFormFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'money'
  | 'date'
  | 'datetime'
  | 'dateRange'
  | 'time'
  | 'user'
  | 'department'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'cascader'
  | 'switch'
  | 'slider'
  | 'rate'
  | 'color'
  | 'uploadFile'
  | 'uploadImage'
  | 'section'
  | 'subform'
  | 'divider'
  | 'alert'

/**
 * 表单选项条目
 */
export interface FormOptionItem {
  /**
   * @desc 展示文案
   */
  label: string
  /**
   * @desc 实际提交值
   */
  value: string
}

/**
 * 表单自动单据编号规则配置
 */
export interface FormSerialNumberConfig {
  /**
   * @desc 是否启用自动单据编号
   * @default false
   */
  enabled: boolean
  /**
   * @desc 单据编号固定前缀（如 BX、CG、QJ）
   * @default 'APV'
   */
  prefix: string
  /**
   * @desc 日期段格式
   * @default 'YYYYMM'
   */
  dateFormat: 'YYYY' | 'YYYYMM' | 'YYYYMMDD' | 'none'
  /**
   * @desc 流水号位数（3 ~ 8 位）
   * @default 4
   */
  digits: number
  /**
   * @desc 流水号重置周期
   * @default 'monthly'
   */
  resetCycle: 'never' | 'yearly' | 'monthly' | 'daily'
  /**
   * @desc 分段连接符
   * @default '-'
   */
  separator: '-' | '' | '/'
}

/**
 * 表单全局布局与展示配置
 */
export interface FormLayoutConfig {
  /**
   * @desc 标签排列方向
   * @default 'horizontal'
   */
  layout: 'horizontal' | 'vertical'
  /**
   * @desc 水平布局时的标签宽度（像素）
   * @default 100
   */
  labelWidth: number
  /**
   * @desc 标签文本对齐方式
   * @default 'right'
   */
  labelAlign: 'left' | 'right'
  /**
   * @desc 表单控件尺寸
   * @default 'middle'
   */
  size: 'small' | 'middle' | 'large'
  /**
   * @desc 栅格列间距（像素）
   * @default 16
   */
  gutter: number
  /**
   * @desc 水平布局时是否显示标签冒号
   * @default true
   */
  colon: boolean
  /**
   * @desc 是否在表单底部显示提交按钮栏
   * @default false
   */
  showSubmitButton?: boolean
  /**
   * @desc 提交按钮文案
   * @default '提交审批'
   */
  submitText: string
  /**
   * @desc 提交按钮排列位置
   * @default 'right'
   */
  submitAlign?: 'left' | 'center' | 'right' | 'block'
  /**
   * @desc 是否同时显示重置按钮
   * @default false
   */
  showResetButton?: boolean
  /**
   * @desc 重置按钮文案
   * @default '重置'
   */
  resetText?: string
  /**
   * @desc 自动单据编号规则
   */
  serialNumber: FormSerialNumberConfig
}

/**
 * 表单节点栅格宽度（24 栅格标准）
 */
export type FormGridSpan = 6 | 8 | 12 | 16 | 18 | 24

/**
 * 表单节点布局配置
 */
export interface FormNodeLayout {
  /**
   * @desc 24 栅格占比
   * @default 24
   */
  span: FormGridSpan
  /**
   * @desc 是否隐藏字段标签
   * @default false
   */
  labelHidden?: boolean
  /**
   * @desc 覆盖全局标签宽度
   */
  labelWidth?: number
}

/**
 * 内置格式校验预设
 */
export type FormValidationPreset =
  | 'email'
  | 'phone'
  | 'url'
  | 'idcard'
  | 'creditCode'

/**
 * 表单字段校验规则
 */
export interface FormFieldValidation {
  /**
   * @desc 是否必填
   * @default false
   */
  required?: boolean
  /**
   * @desc 自定义必填错误提示
   */
  requiredMessage?: string
  /**
   * @desc 文本最小长度
   */
  minLength?: number
  /**
   * @desc 文本最大长度
   */
  maxLength?: number
  /**
   * @desc 数值最小值
   */
  min?: number
  /**
   * @desc 数值最大值
   */
  max?: number
  /**
   * @desc 自定义正则字符串
   */
  pattern?: string
  /**
   * @desc 正则校验失败提示
   */
  patternMessage?: string
  /**
   * @desc 内置格式校验预设
   */
  preset?: FormValidationPreset
}

/**
 * 表单字段交互状态
 */
export interface FormFieldState {
  /**
   * @desc 是否禁用
   * @default false
   */
  disabled?: boolean
  /**
   * @desc 是否只读
   * @default false
   */
  readonly?: boolean
  /**
   * @desc 是否默认隐藏
   * @default false
   */
  hidden?: boolean
}

/**
 * 表单 Schema 节点（支持字段、布局容器与明细子表）
 */
export interface FormNodeSchema {
  /**
   * @desc 不可变节点唯一标识，用于渲染 Key、选中态与联动目标引用
   */
  id: string
  /**
   * @desc 数据字段名（展示/分组类组件可省略）
   */
  name?: string
  /**
   * @desc 控件类型
   */
  type: ApprovalFormFieldType
  /**
   * @desc 字段标题
   */
  label: string
  /**
   * @desc 字段标题旁的气泡提示文案
   */
  tooltip?: string
  /**
   * @desc 字段辅助说明或填写提示
   */
  description?: string
  /**
   * @desc 数值/金额字段的声明式自动计算公式（如 SUM(items.amount) 或 {price} * {qty}）
   */
  formula?: string
  /**
   * @desc 布局与栅格配置
   */
  layout: FormNodeLayout
  /**
   * @desc 控件专属属性（占位符、选项、精度、日期格式等）
   */
  componentProps: Record<string, unknown>
  /**
   * @desc 字段默认值（保留真实类型）
   */
  defaultValue?: unknown
  /**
   * @desc 校验规则配置
   */
  validation?: FormFieldValidation
  /**
   * @desc 禁用/只读/隐藏状态
   */
  state?: FormFieldState
  /**
   * @desc 容器子节点（section 分组区块或 subform 明细子表列）
   */
  children?: FormNodeSchema[]
}

/**
 * 表单联动条件运算符
 */
export type FormLinkageOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'contains'
  | 'empty'
  | 'notEmpty'

/**
 * 表单联动动作效果
 */
export type FormLinkageEffect =
  | 'show'
  | 'hide'
  | 'require'
  | 'optional'
  | 'disable'
  | 'enable'
  | 'readonly'
  | 'editable'

/**
 * 表单联动条件项
 */
export interface FormLinkageCondition {
  /**
   * @desc 监听的数据字段名
   */
  field: string
  /**
   * @desc 比较运算符
   */
  operator: FormLinkageOperator
  /**
   * @desc 比较目标值
   */
  value?: string
}

/**
 * 表单联动动作项
 */
export interface FormLinkageAction {
  /**
   * @desc 受影响的节点 id
   */
  targetId: string
  /**
   * @desc 触发效果
   */
  effect: FormLinkageEffect
}

/**
 * 声明式表单联动规则
 */
export interface FormLinkageRule {
  /**
   * @desc 规则唯一标识
   */
  id: string
  /**
   * @desc 规则名称
   */
  name: string
  /**
   * @desc 是否启用
   */
  enabled: boolean
  /**
   * @desc 触发条件组
   */
  when: {
    /**
     * @desc 条件组合逻辑
     */
    logic: 'and' | 'or'
    /**
     * @desc 条件列表
     */
    conditions: FormLinkageCondition[]
  }
  /**
   * @desc 满足条件时执行的动作列表
   */
  actions: FormLinkageAction[]
}

/**
 * 审批表单完整 Schema
 */
export interface ApprovalFormSchema {
  /**
   * @desc JSON Schema 协议标识
   */
  $schema: string
  /**
   * @desc 表单 Schema 版本号
   */
  version: string
  /**
   * @desc 表单全局布局与展示配置
   */
  config: FormLayoutConfig
  /**
   * @desc 表单节点树
   */
  fields: FormNodeSchema[]
  /**
   * @desc 声明式字段联动规则
   */
  rules?: FormLinkageRule[]
}

export interface ApprovalFormField {
  key: string
  label: string
  type: ApprovalFormFieldType
  required: boolean
  /**
   * @desc 输入占位提示
   */
  placeholder?: string
  /**
   * @desc 默认值
   */
  defaultValue?: string
  /**
   * @desc select/radio/checkbox/cascader 的可选项
   */
  options?: string[]
  /**
   * @desc 是否支持多选
   */
  multiple?: boolean
  /**
   * @desc 是否可清空
   */
  clearable?: boolean
  /**
   * @desc 是否禁用
   */
  disabled?: boolean
  /**
   * @desc 是否隐藏
   */
  hidden?: boolean
  /**
   * @desc 字段宽度
   */
  width?: 'full' | 'half'
  /**
   * @desc 预设类型标识(邮箱/手机号等)
   */
  preset?: string
}

export interface ApprovalNotificationSettings {
  channels: string[]
  onSubmit: boolean
  onPending: boolean
  onApproved: boolean
  onRejected: boolean
  onCc: boolean
  onTimeout: boolean
}

export interface ApprovalGlobalTimeoutSettings {
  enabled: boolean
  hours: number
  remindEveryHours: number
  escalation: 'none' | 'admin' | 'superior'
}

export interface ApprovalExceptionPolicy {
  emptyApprover: 'autoPass' | 'admin' | 'error'
  duplicateApprover: 'dedupe' | 'keep'
  nodeFailure: 'pause' | 'terminate' | 'retry'
}

export interface ApprovalInitiationRules {
  allowRevoke: boolean
  allowResubmit: boolean
  maxResubmitCount: number
  allowUrge: boolean
  allowTerminate: boolean
}

export interface ApprovalDataPermission {
  dataScope: 'self' | 'department' | 'all'
  adminUserIds: string[]
}

export type ApprovalAutomationTrigger = 'start' | 'nodeComplete' | 'end'
export type ApprovalAutomationType = 'webhook' | 'status'

export interface ApprovalAutomationAction {
  id: string
  name: string
  trigger: ApprovalAutomationTrigger
  type: ApprovalAutomationType
  target: string
  enabled: boolean
}

export interface ApprovalWorkflowExtensions {
  notifications: ApprovalNotificationSettings
  timeout: ApprovalGlobalTimeoutSettings
  exception: ApprovalExceptionPolicy
  initiation: ApprovalInitiationRules
  dataPermission: ApprovalDataPermission
  automation: ApprovalAutomationAction[]
  /**
   * @desc 部门 × 角色 审批矩阵配置表
   */
  approvalMatrix: ApprovalMatrixRow[]
}

export interface ApprovalWorkflowSettings {
  id: string
  name: string
  group: string
  version: string
  state: ApprovalPublishState
  description: string
  allowRevoke: boolean
  allowResubmit: boolean
  allowUrge: boolean
  enableWatermark: boolean
  enableSignature: boolean
  notifyChannels: string[]
  adminUsers: ApprovalUserRef[]
}

export interface ApprovalWorkflowSchema {
  $schema: string
  settings: ApprovalWorkflowSettings
  /**
   * @desc 由 formSchema 派生的扁平字段列表，供流程条件与字段权限使用
   */
  formFields: ApprovalFormField[]
  /**
   * @desc 完整表单设计 Schema，用于表单设计器与运行时渲染
   */
  formSchema: ApprovalFormSchema
  nodes: ApprovalNode[]
  /**
   * @desc 扩展配置（字段权限、通知、超时、自动化等）
   */
  extensions: ApprovalWorkflowExtensions
}

export interface ApprovalPaletteItem {
  type: ApprovalNodeType
  title: string
  description: string
  icon: string
  accent: string
}

export interface ApprovalTemplateItem {
  id: string
  title: string
  description: string
  icon: string
  nodes: ApprovalNode[]
}

export interface ApprovalValidationIssue {
  id: string
  level: ApprovalValidationLevel
  title: string
  description: string
  nodeId?: string
}

export interface ApprovalSimulationInput {
  /**
   * @desc 模拟发起人姓名（对应系统维度 __initiator__）
   */
  applicant: string
  /**
   * @desc 模拟发起人部门（对应系统维度 __initiatorDept__）
   */
  department: string
  /**
   * @desc 模拟发起人角色 / 职级（对应系统维度 __initiatorRole__）
   */
  initiatorRole: string
  /**
   * @desc 表单字段测试值映射（按表单真实字段 key 索引）
   */
  formValues: Record<string, unknown>
}

export interface ApprovalSimulationStep {
  nodeId: string
  title: string
  status: 'pending' | 'passed' | 'skipped'
  actor: string
  reason: string
  /**
   * @desc 命中的条件分支 id（条件节点有效，供画布路径高亮）
   */
  branchId?: string
  /**
   * @desc 节点触发的前/后附加动作执行摘要
   */
  actionsTriggered?: string[]
}
