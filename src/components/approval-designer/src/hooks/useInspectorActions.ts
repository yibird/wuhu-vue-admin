import type {
  ApprovalActionKey,
  ApprovalNode,
  ApprovalNodeConfig,
  ApprovalTimeoutRule,
} from '../types'

export interface ApprovalInspectorActionEmit {
  updateConfig: (id: string, patch: Partial<ApprovalNodeConfig>) => void
  updateNode: (id: string, patch: Partial<ApprovalNode>) => void
}

export function useApprovalInspectorActions(
  getNode: () => ApprovalNode | undefined,
  emit: ApprovalInspectorActionEmit
) {
  function updateNodeTitle(value: string) {
    const node = getNode()
    if (!node) return
    emit.updateNode(node.id, { title: value })
  }

  function updateNodeDescription(value: string) {
    const node = getNode()
    if (!node) return
    emit.updateNode(node.id, { description: value })
  }

  function updateActions(values: ApprovalActionKey[]) {
    const node = getNode()
    if (!node) return
    emit.updateConfig(node.id, { actions: values })
  }

  function updateTimeout(patch: Partial<ApprovalTimeoutRule>) {
    const node = getNode()
    if (!node) return
    emit.updateConfig(node.id, {
      timeout: {
        ...node.config.timeout,
        ...patch,
      },
    })
  }

  function updateTimeoutEnabled(checked: boolean) {
    updateTimeout({ enabled: checked })
  }

  function updateTimeoutHours(value: number | null) {
    updateTimeout({ hours: Math.max(1, value ?? 1) })
  }

  function updateTimeoutRemindEveryHours(value: number | null) {
    updateTimeout({ remindEveryHours: Math.max(1, value ?? 1) })
  }

  return {
    updateActions,
    updateNodeDescription,
    updateNodeTitle,
    updateTimeoutEnabled,
    updateTimeoutHours,
    updateTimeoutRemindEveryHours,
  }
}
