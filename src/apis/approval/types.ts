import type { BaseQuery, BaseModel } from '#/http'
import type { ApprovalWorkflowSchema } from '@/components/approval-designer'

/**
 * 审批流状态
 */
export type ApprovalDefinitionState = 'draft' | 'published' | 'disabled'

/**
 * 审批实例状态
 */
export type ApprovalInstanceStatus =
  | 'running'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'timeout'
  | 'terminated'

/**
 * 审批实例节点状态
 */
export type ApprovalInstanceStepStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'skipped'

export interface ApprovalDefinitionResp extends BaseModel {
  /**
   * @desc 审批流名称
   */
  name: string
  /**
   * @desc 审批流编码
   */
  code: string
  /**
   * @desc 分类 id
   */
  categoryId: string
  /**
   * @desc 分类名称
   */
  categoryName: string
  /**
   * @desc 图标
   */
  icon?: string
  /**
   * @desc 描述
   */
  description?: string
  /**
   * @desc 状态
   */
  state: ApprovalDefinitionState
  /**
   * @desc 流程 Schema
   */
  schema: ApprovalWorkflowSchema
  /**
   * @desc 节点数量
   */
  nodeCount: number
  /**
   * @desc 实例数量
   */
  instanceCount: number
  /**
   * @desc 负责人 id
   */
  ownerId: string
  /**
   * @desc 负责人名称
   */
  ownerName: string
}

export interface ApprovalDefinitionQuery extends BaseQuery {
  /**
   * @desc 名称/编码关键词
   */
  keyword?: string
  /**
   * @desc 分类 id
   */
  categoryId?: string
  /**
   * @desc 状态
   */
  state?: ApprovalDefinitionState
  /**
   * @desc 负责人 id
   */
  ownerId?: string
}

export interface CreateApprovalDefinitionReq {
  /**
   * @desc 名称
   */
  name: string
  /**
   * @desc 编码,不传时由后端生成
   */
  code?: string
  /**
   * @desc 分类 id
   */
  categoryId: string
  /**
   * @desc 图标
   */
  icon?: string
  /**
   * @desc 描述
   */
  description?: string
  /**
   * @desc 流程 Schema
   */
  schema: ApprovalWorkflowSchema
  /**
   * @desc 负责人 id
   */
  ownerId?: string
  /**
   * @desc 负责人名称
   */
  ownerName?: string
  /**
   * @desc 是否在本次保存时自动写入版本历史（发布前落盘可传 false 避免重复记录）
   * @default true
   */
  recordVersion?: boolean
  /**
   * @desc 本次保存的版本说明
   */
  versionRemark?: string
}

export interface UpdateApprovalDefinitionReq extends Partial<CreateApprovalDefinitionReq> {
  /**
   * @desc 审批流 id
   */
  id: string
}

/**
 * 审批流版本快照类型
 */
export type ApprovalDefinitionVersionKind = 'draft' | 'published'

/**
 * 审批流版本历史记录
 */
export interface ApprovalDefinitionVersion {
  /**
   * @desc 版本记录唯一 id
   */
  id: string
  /**
   * @desc 版本号（草稿为 v1/v2...，发布为语义版本号）
   */
  version: string
  /**
   * @desc 版本类型（草稿保存 / 正式发布）
   */
  kind: ApprovalDefinitionVersionKind
  /**
   * @desc 版本变更说明
   */
  remark?: string
  /**
   * @desc 所属分类 id
   */
  categoryId: string
  /**
   * @desc 操作人名称
   */
  operatorName: string
  /**
   * @desc 保存时间（ISO 字符串）
   */
  savedAt: string
  /**
   * @desc 审批流完整 Schema 快照
   */
  schema: ApprovalWorkflowSchema
}

/**
 * 发布审批流请求参数
 */
export interface PublishApprovalDefinitionReq {
  /**
   * @desc 审批流 id
   */
  id: string
  /**
   * @desc 发布版本号
   */
  version?: string
  /**
   * @desc 本次发布说明
   */
  remark?: string
  /**
   * @desc 发布操作人名称
   */
  operatorName?: string
}

export interface ApprovalCategoryResp extends BaseModel {
  /**
   * @desc 分类名称
   */
  name: string
  /**
   * @desc 分类编码
   */
  code: string
  /**
   * @desc 描述
   */
  description?: string
  /**
   * @desc 图标
   */
  icon?: string
  /**
   * @desc 主题色
   */
  color?: string
  /**
   * @desc 流程数量
   */
  definitionCount: number
}

export interface CreateApprovalCategoryReq {
  /**
   * @desc 分类名称
   */
  name: string
  /**
   * @desc 分类编码
   */
  code?: string
  /**
   * @desc 描述
   */
  description?: string
  /**
   * @desc 图标
   */
  icon?: string
  /**
   * @desc 主题色
   */
  color?: string
  /**
   * @desc 排序
   */
  sort?: number
}

export interface UpdateApprovalCategoryReq extends Partial<CreateApprovalCategoryReq> {
  /**
   * @desc 分类 id
   */
  id: string
}

export interface ApprovalInstanceStep {
  /**
   * @desc 节点 id
   */
  id: string
  /**
   * @desc 节点名称
   */
  nodeName: string
  /**
   * @desc 处理人
   */
  approverName: string
  /**
   * @desc 节点状态
   */
  status: ApprovalInstanceStepStatus
  /**
   * @desc 处理意见
   */
  comment?: string
  /**
   * @desc 处理时间
   */
  handledAt?: string
}

export interface ApprovalInstanceResp extends BaseModel {
  /**
   * @desc 审批流 id
   */
  definitionId: string
  /**
   * @desc 审批流名称
   */
  definitionName: string
  /**
   * @desc 实例标题
   */
  title: string
  /**
   * @desc 发起人 id
   */
  initiatorId: string
  /**
   * @desc 发起人名称
   */
  initiatorName: string
  /**
   * @desc 发起人部门
   */
  deptName?: string
  /**
   * @desc 实例状态
   */
  status: ApprovalInstanceStatus
  /**
   * @desc 当前节点
   */
  currentNode?: string
  /**
   * @desc 进度(0-100)
   */
  progress: number
  /**
   * @desc 开始时间
   */
  startedAt: string
  /**
   * @desc 结束时间
   */
  finishedAt?: string
  /**
   * @desc 耗时(毫秒)
   */
  durationMs?: number
  /**
   * @desc 审批节点流转记录
   */
  steps: ApprovalInstanceStep[]
}

export interface ApprovalInstanceQuery extends BaseQuery {
  /**
   * @desc 关键词(标题/发起人)
   */
  keyword?: string
  /**
   * @desc 审批流 id
   */
  definitionId?: string
  /**
   * @desc 实例状态
   */
  status?: ApprovalInstanceStatus
}

export interface ApprovalMonitorSummary {
  /**
   * @desc 实例总数
   */
  total: number
  /**
   * @desc 运行中
   */
  running: number
  /**
   * @desc 待审批
   */
  pending: number
  /**
   * @desc 已通过
   */
  approved: number
  /**
   * @desc 已驳回
   */
  rejected: number
  /**
   * @desc 已超时
   */
  timeout: number
  /**
   * @desc 通过率(0-100)
   */
  successRate: number
  /**
   * @desc 平均耗时(毫秒)
   */
  averageDurationMs: number
}

/**
 * 管理员流程干预动作类型
 */
export type ApprovalInterventionAction =
  | 'reassign'
  | 'jump'
  | 'forceApprove'
  | 'terminate'

/**
 * 管理员流程干预请求参数
 */
export interface ApprovalInterventionReq {
  /**
   * @desc 审批实例 id
   */
  instanceId: string
  /**
   * @desc 干预动作类型
   */
  action: ApprovalInterventionAction
  /**
   * @desc 目标处理人名称（reassign 时必填）
   */
  targetApproverName?: string
  /**
   * @desc 目标节点名称（jump 时必填）
   */
  targetNodeName?: string
  /**
   * @desc 干预原因（写入流转审计记录）
   */
  reason: string
  /**
   * @desc 干预操作人名称
   */
  operatorName?: string
}

/**
 * 流程代理（出差委托）记录
 */
export interface ApprovalDelegationResp {
  /**
   * @desc 代理规则 id
   */
  id: string
  /**
   * @desc 委托人名称
   */
  delegatorName: string
  /**
   * @desc 代理人名称
   */
  delegateeName: string
  /**
   * @desc 代理范围（'all' 表示全部审批流，否则为指定审批流 id）
   */
  definitionId: string
  /**
   * @desc 代理范围展示名称
   */
  definitionName: string
  /**
   * @desc 生效开始日期（YYYY-MM-DD）
   */
  startDate: string
  /**
   * @desc 生效结束日期（YYYY-MM-DD）
   */
  endDate: string
  /**
   * @desc 委托原因
   */
  reason?: string
  /**
   * @desc 是否启用
   */
  enabled: boolean
  /**
   * @desc 创建时间
   */
  createdAt: string
}

/**
 * 新建流程代理请求参数
 */
export interface CreateApprovalDelegationReq {
  /**
   * @desc 委托人名称
   */
  delegatorName: string
  /**
   * @desc 代理人名称
   */
  delegateeName: string
  /**
   * @desc 代理范围（'all' 或审批流 id）
   */
  definitionId: string
  /**
   * @desc 代理范围展示名称
   */
  definitionName: string
  /**
   * @desc 生效开始日期
   */
  startDate: string
  /**
   * @desc 生效结束日期
   */
  endDate: string
  /**
   * @desc 委托原因
   */
  reason?: string
}
