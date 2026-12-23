import { useIntervalFn } from '@vueuse/core'
import { message } from 'antdv-next'
import {
  createApprovalDelegationApi,
  deleteApprovalDelegationApi,
  getApprovalDefinitionPageListApi,
  getApprovalDelegationListApi,
  getApprovalInstancePageListApi,
  getApprovalInstanceRecordApi,
  getApprovalMonitorSummaryApi,
  interveneApprovalInstanceApi,
  toggleApprovalDelegationApi,
} from '@/apis'
import { usePagination, useRequest } from '@/hooks'
import type {
  ApprovalDelegationResp,
  ApprovalInstanceQuery,
  ApprovalInstanceResp,
  ApprovalInstanceStatus,
  ApprovalInterventionReq,
  CreateApprovalDelegationReq,
} from '@/apis'

const REFRESH_INTERVAL = 15_000

export function useApprovalMonitor() {
  const keyword = shallowRef('')
  const definitionId = shallowRef<string>()
  const status = shallowRef<ApprovalInstanceStatus>()
  const drawerOpen = shallowRef(false)
  const detail = shallowRef<ApprovalInstanceResp>()
  const detailLoading = shallowRef(false)
  const interventionBusy = shallowRef(false)
  const delegationBusy = shallowRef(false)

  const { data: summaryData, refreshAsync: refreshSummaryAsync } = useRequest(
    () => getApprovalMonitorSummaryApi()
  )
  const summary = computed(() => summaryData.value?.data)

  const { data: delegationData, refreshAsync: refreshDelegationsAsync } =
    useRequest(() => getApprovalDelegationListApi())
  const delegations = computed<ApprovalDelegationResp[]>(
    () => delegationData.value?.data ?? []
  )
  const activeDelegationCount = computed(
    () => delegations.value.filter((item) => item.enabled).length
  )

  const { data: definitionData } = useRequest(() =>
    getApprovalDefinitionPageListApi({ current: 1, pageSize: 100 })
  )
  const definitionOptions = computed(() =>
    (definitionData.value?.data?.list ?? []).map((item) => ({
      label: item.name,
      value: item.id,
    }))
  )

  const {
    list,
    loading,
    pagination,
    run,
    refreshAsync: refreshInstancesAsync,
  } = usePagination(
    (query: ApprovalInstanceQuery) => getApprovalInstancePageListApi(query),
    { defaultPageSize: 10 }
  )

  const { current, pageSize, total, changePage } = pagination

  function buildQuery(): Partial<ApprovalInstanceQuery> {
    const text = keyword.value.trim()
    return {
      ...(text ? { keyword: text } : {}),
      ...(definitionId.value ? { definitionId: definitionId.value } : {}),
      ...(status.value ? { status: status.value } : {}),
    }
  }

  function search() {
    run(buildQuery())
  }

  function reset() {
    keyword.value = ''
    definitionId.value = undefined
    status.value = undefined
    run(buildQuery())
  }

  function onPageChange(page: number, size: number) {
    changePage(page, size)
  }

  async function refreshAll() {
    await Promise.all([refreshInstancesAsync(), refreshSummaryAsync()])
  }

  async function openDetail(record: ApprovalInstanceResp) {
    drawerOpen.value = true
    detailLoading.value = true
    try {
      const response = await getApprovalInstanceRecordApi({ id: record.id })
      detail.value = response.data
    } finally {
      detailLoading.value = false
    }
  }

  function closeDetail() {
    drawerOpen.value = false
    detail.value = undefined
  }

  async function interveneDetail(req: ApprovalInterventionReq) {
    if (interventionBusy.value) return false
    interventionBusy.value = true
    try {
      const response = await interveneApprovalInstanceApi(req)
      detail.value = response.data
      await refreshAll()
      message.success('管理员流程干预已执行并记录审计日志')
      return true
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : '流程干预失败，请稍后重试'
      )
      return false
    } finally {
      interventionBusy.value = false
    }
  }

  async function createDelegation(payload: CreateApprovalDelegationReq) {
    if (delegationBusy.value) return
    delegationBusy.value = true
    try {
      await createApprovalDelegationApi(payload)
      await refreshDelegationsAsync()
      message.success('流程代理规则已创建')
    } catch (error) {
      message.error(error instanceof Error ? error.message : '创建代理规则失败')
    } finally {
      delegationBusy.value = false
    }
  }

  async function toggleDelegation(id: string, enabled: boolean) {
    try {
      await toggleApprovalDelegationApi(id, enabled)
      await refreshDelegationsAsync()
      message.success(enabled ? '代理规则已启用' : '代理规则已停用')
    } catch {
      message.error('更新代理状态失败')
    }
  }

  async function removeDelegation(id: string) {
    try {
      await deleteApprovalDelegationApi(id)
      await refreshDelegationsAsync()
      message.success('代理规则已删除')
    } catch {
      message.error('删除代理规则失败')
    }
  }

  const { pause, resume } = useIntervalFn(
    () => void refreshAll(),
    REFRESH_INTERVAL,
    {
      immediate: false,
    }
  )

  onActivated(() => resume())
  onDeactivated(() => pause())
  onBeforeUnmount(() => pause())

  return {
    activeDelegationCount,
    current,
    definitionId,
    definitionOptions,
    delegationBusy,
    delegations,
    detail,
    detailLoading,
    drawerOpen,
    interventionBusy,
    keyword,
    list,
    loading,
    pageSize,
    status,
    summary,
    total,
    closeDetail,
    createDelegation,
    interveneDetail,
    onPageChange,
    openDetail,
    refreshAll,
    removeDelegation,
    reset,
    search,
    toggleDelegation,
  }
}
