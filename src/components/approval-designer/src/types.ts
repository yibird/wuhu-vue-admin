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
export type ApprovalActionKey =
  | 'agree'
  | 'reject'
  | 'transfer'
  | 'addSigner'
  | 'rollback'
  | 'comment'
export type ApprovalValidationLevel = 'error' | 'warning' | 'success'
export type ApprovalPublishState = 'draft' | 'testing' | 'published'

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
}

export interface ApprovalConditionRule {
  id: string
  field: string
  label: string
  operator: ConditionOperator
  value: string
  secondValue?: string
}

export interface ApprovalTimeoutRule {
  enabled: boolean
  hours: number
  remindEveryHours: number
  escalateTo: ApprovalUserRef[]
  autoAction: 'none' | 'autoPass' | 'autoReject' | 'transferAdmin'
}

export interface ApprovalAssigneeConfig {
  mode: ApprovalAssigneeMode
  users: ApprovalUserRef[]
  roles: string[]
  formField?: string
  supervisorLevel: number
  multiMode: ApprovalMultiMode
  percent: number
  emptyStrategy: EmptyApproverStrategy
  allowSelfApproval: boolean
  deduplicate: boolean
}

export interface ApprovalNodeConfig {
  assignee: ApprovalAssigneeConfig
  actions: ApprovalActionKey[]
  conditionRules: ApprovalConditionRule[]
  fieldPermissions: ApprovalFieldPermission[]
  timeout: ApprovalTimeoutRule
  ccUsers: ApprovalUserRef[]
  formRequiredFields: string[]
  messageTemplate: string
  webhookUrl: string
  subProcessId: string
  script: string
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
  rules: ApprovalConditionRule[]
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

/**
 * 扩展配置中的字段权限角色
 */
export type ApprovalPermissionRole = 'applicant' | 'approver' | 'handler'

export interface ApprovalRoleFieldPermission {
  role: ApprovalPermissionRole
  field: string
  mode: FieldPermissionMode
  required: boolean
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
  roleFieldPermissions: ApprovalRoleFieldPermission[]
  notifications: ApprovalNotificationSettings
  timeout: ApprovalGlobalTimeoutSettings
  exception: ApprovalExceptionPolicy
  initiation: ApprovalInitiationRules
  dataPermission: ApprovalDataPermission
  automation: ApprovalAutomationAction[]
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
  amount: number
  leaveDays: number
  department: string
  applicant: string
  assetType: string
}

export interface ApprovalSimulationStep {
  nodeId: string
  title: string
  status: 'pending' | 'passed' | 'skipped'
  actor: string
  reason: string
}
