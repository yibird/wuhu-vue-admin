import { getBaseApi } from '@/apis/util'
import { apiRequest } from '@/utils'
import { HTTP_METHOD } from '@/constants'

export type {
  ApprovalCategoryResp,
  ApprovalDefinitionQuery,
  ApprovalDefinitionResp,
  ApprovalDefinitionState,
  ApprovalDefinitionVersion,
  ApprovalDefinitionVersionKind,
  ApprovalDelegationResp,
  ApprovalInstanceQuery,
  ApprovalInstanceResp,
  ApprovalInstanceStatus,
  ApprovalInstanceStep,
  ApprovalInstanceStepStatus,
  ApprovalInterventionAction,
  ApprovalInterventionReq,
  ApprovalMonitorSummary,
  CreateApprovalCategoryReq,
  CreateApprovalDefinitionReq,
  CreateApprovalDelegationReq,
  PublishApprovalDefinitionReq,
  UpdateApprovalCategoryReq,
  UpdateApprovalDefinitionReq,
} from './types'

import type { ApiResult } from '#/http'
import type {
  ApprovalCategoryResp,
  ApprovalDefinitionResp,
  ApprovalDefinitionVersion,
  ApprovalDelegationResp,
  ApprovalInstanceResp,
  ApprovalInterventionReq,
  ApprovalMonitorSummary,
  CreateApprovalCategoryReq,
  CreateApprovalDefinitionReq,
  CreateApprovalDelegationReq,
  PublishApprovalDefinitionReq,
  UpdateApprovalCategoryReq,
  UpdateApprovalDefinitionReq,
} from './types'

export const {
  getPageListApi: getApprovalDefinitionPageListApi,
  getRecordApi: getApprovalDefinitionRecordApi,
  createApi: createApprovalDefinitionApi,
  updateApi: updateApprovalDefinitionApi,
  deleteApi: deleteApprovalDefinitionApi,
} = getBaseApi<
  ApprovalDefinitionResp,
  ApprovalDefinitionResp,
  CreateApprovalDefinitionReq,
  UpdateApprovalDefinitionReq
>('/approval/definition')

/**
 * 获取审批流版本历史列表（按时间倒序）
 * @param id 审批流 id
 * @returns 版本历史列表
 */
export function getApprovalDefinitionVersionsApi(id: string) {
  return apiRequest<ApiResult<ApprovalDefinitionVersion[]>>(
    '/approval/definition/getVersions',
    {
      method: HTTP_METHOD.Get,
      searchParams: { id },
    }
  )
}

/**
 * 发布审批流
 * @param params 审批流 id 或发布配置参数
 * @returns 审批流 id
 */
export function publishApprovalDefinitionApi(
  params: string | PublishApprovalDefinitionReq
) {
  const payload = typeof params === 'string' ? { id: params } : params
  return apiRequest<ApiResult<string>>('/approval/definition/publish', {
    method: HTTP_METHOD.Post,
    json: payload,
  })
}

/**
 * 复制审批流
 * @param id 审批流 id
 * @returns 新审批流 id
 */
export function duplicateApprovalDefinitionApi(id: string) {
  return apiRequest<ApiResult<string>>('/approval/definition/duplicate', {
    method: HTTP_METHOD.Post,
    json: { id },
  })
}

/**
 * 审批分类列表
 * @returns 分类列表
 */
export function getApprovalCategoryListApi() {
  return apiRequest<ApiResult<ApprovalCategoryResp[]>>(
    '/approval/category/getList',
    { method: HTTP_METHOD.Get }
  )
}

/**
 * 创建审批分类
 * @param data 分类信息
 * @returns 分类 id
 */
export function createApprovalCategoryApi(data: CreateApprovalCategoryReq) {
  return apiRequest<ApiResult<string>>('/approval/category/create', {
    method: HTTP_METHOD.Post,
    json: data,
  })
}

/**
 * 更新审批分类
 * @param data 分类信息
 * @returns 分类 id
 */
export function updateApprovalCategoryApi(data: UpdateApprovalCategoryReq) {
  return apiRequest<ApiResult<string>>('/approval/category/update', {
    method: HTTP_METHOD.Post,
    json: data,
  })
}

/**
 * 删除审批分类
 * @param ids 分类 id 列表
 * @returns 删除数量
 */
export function deleteApprovalCategoryApi(ids: Array<string | number>) {
  return apiRequest<ApiResult<number>>('/approval/category/del', {
    method: HTTP_METHOD.Post,
    json: ids,
  })
}

export const {
  getPageListApi: getApprovalInstancePageListApi,
  getRecordApi: getApprovalInstanceRecordApi,
} = getBaseApi<ApprovalInstanceResp, ApprovalInstanceResp>('/approval/instance')

/**
 * 审批实例监控统计
 * @returns 监控统计
 */
export function getApprovalMonitorSummaryApi() {
  return apiRequest<ApiResult<ApprovalMonitorSummary>>(
    '/approval/monitor/getSummary'
  )
}

/**
 * 管理员干预在途审批实例（换人 / 强跳 / 强制归档 / 强制终止）
 */
export function interveneApprovalInstanceApi(data: ApprovalInterventionReq) {
  return apiRequest<ApiResult<ApprovalInstanceResp>>(
    '/approval/instance/intervene',
    {
      method: HTTP_METHOD.Post,
      json: data,
    }
  )
}

/**
 * 查询流程代理（出差委托）列表
 */
export function getApprovalDelegationListApi() {
  return apiRequest<ApiResult<ApprovalDelegationResp[]>>(
    '/approval/delegation/getList',
    { method: HTTP_METHOD.Get }
  )
}

/**
 * 新增流程代理规则
 */
export function createApprovalDelegationApi(data: CreateApprovalDelegationReq) {
  return apiRequest<ApiResult<ApprovalDelegationResp>>(
    '/approval/delegation/create',
    {
      method: HTTP_METHOD.Post,
      json: data,
    }
  )
}

/**
 * 启用 / 停用流程代理规则
 */
export function toggleApprovalDelegationApi(id: string, enabled: boolean) {
  return apiRequest<ApiResult<ApprovalDelegationResp>>(
    '/approval/delegation/toggle',
    {
      method: HTTP_METHOD.Post,
      json: { id, enabled },
    }
  )
}

/**
 * 删除流程代理规则
 */
export function deleteApprovalDelegationApi(id: string) {
  return apiRequest<ApiResult<boolean>>('/approval/delegation/del', {
    method: HTTP_METHOD.Post,
    json: { id },
  })
}
