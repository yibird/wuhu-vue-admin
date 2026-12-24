import { cloneDeep } from 'es-toolkit/object/cloneDeep'
import type {
  ApprovalBranch,
  ApprovalNode,
  ApprovalWorkflowSchema,
} from '../types'

export function cloneSchema(
  schema: ApprovalWorkflowSchema
): ApprovalWorkflowSchema {
  return cloneDeep(schema)
}

export function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export function collectNodes(nodes: readonly ApprovalNode[]): ApprovalNode[] {
  const result: ApprovalNode[] = []
  const walk = (list: readonly ApprovalNode[]) => {
    for (const node of list) {
      result.push(node)
      if (node.branches?.length) {
        for (const branch of node.branches) {
          walk(branch.nodes)
        }
      }
      if (node.children?.length) {
        walk(node.children)
      }
    }
  }
  walk(nodes)
  return result
}

function mapBranchesShared(
  branches: readonly ApprovalBranch[] | undefined,
  transformNodes: (nodes: ApprovalNode[]) => ApprovalNode[]
): ApprovalBranch[] | undefined {
  if (!branches?.length) return branches as ApprovalBranch[] | undefined
  let changed = false
  const next = branches.map((branch) => {
    const nextNodes = transformNodes(branch.nodes)
    if (nextNodes !== branch.nodes) {
      changed = true
      return { ...branch, nodes: nextNodes }
    }
    return branch
  })
  return changed ? next : (branches as ApprovalBranch[])
}

/**
 * 不可变更新节点树（结构共享：未修改分支保留原引用）
 */
export function updateNodeTree(
  nodes: ApprovalNode[],
  id: string,
  updater: (node: ApprovalNode) => ApprovalNode
): ApprovalNode[] {
  let changed = false
  const next = nodes.map((node) => {
    let current = node
    if (current.id === id) {
      current = updater(current)
    }

    const nextChildren = current.children
      ? updateNodeTree(current.children, id, updater)
      : current.children
    const nextBranches = mapBranchesShared(current.branches, (branchNodes) =>
      updateNodeTree(branchNodes, id, updater)
    )

    if (
      current !== node ||
      nextChildren !== current.children ||
      nextBranches !== current.branches
    ) {
      changed = true
      return nextChildren !== current.children ||
        nextBranches !== current.branches
        ? { ...current, children: nextChildren, branches: nextBranches }
        : current
    }
    return node
  })
  return changed ? next : nodes
}

/**
 * 不可变移除节点（结构共享）
 */
export function removeNodeTree(
  nodes: ApprovalNode[],
  id: string
): ApprovalNode[] {
  let changed = false
  const next: ApprovalNode[] = []

  for (const node of nodes) {
    if (node.id === id && !node.required) {
      changed = true
      continue
    }
    const nextChildren = node.children
      ? removeNodeTree(node.children, id)
      : node.children
    const nextBranches = mapBranchesShared(node.branches, (branchNodes) =>
      removeNodeTree(branchNodes, id)
    )

    if (nextChildren !== node.children || nextBranches !== node.branches) {
      changed = true
      next.push({ ...node, children: nextChildren, branches: nextBranches })
    } else {
      next.push(node)
    }
  }

  return changed ? next : nodes
}

/**
 * 不可变在目标节点后插入新节点（结构共享）
 */
export function insertNodeAfter(
  nodes: ApprovalNode[],
  targetId: string,
  newNode: ApprovalNode
): ApprovalNode[] {
  let changed = false
  const next: ApprovalNode[] = []

  for (const node of nodes) {
    const nextChildren = node.children
      ? insertNodeAfter(node.children, targetId, newNode)
      : node.children
    const nextBranches = mapBranchesShared(node.branches, (branchNodes) =>
      insertNodeAfter(branchNodes, targetId, newNode)
    )

    const current =
      nextChildren !== node.children || nextBranches !== node.branches
        ? ((changed = true),
          { ...node, children: nextChildren, branches: nextBranches })
        : node

    next.push(current)
    if (node.id === targetId) {
      changed = true
      next.push(newNode)
    }
  }

  return changed ? next : nodes
}

/**
 * 在同级节点中移动节点顺序（结构共享）
 */
export function moveNodeTree(
  nodes: ApprovalNode[],
  id: string,
  offset: -1 | 1
): ApprovalNode[] {
  const index = nodes.findIndex((node) => node.id === id)
  if (index !== -1) {
    const targetIndex = index + offset
    if (targetIndex < 0 || targetIndex >= nodes.length) return nodes
    // 固定节点(发起/结束)不能参与换位,避免破坏流程首尾
    if (nodes[index].required || nodes[targetIndex].required) return nodes

    const next = [...nodes]
    ;[next[index], next[targetIndex]] = [next[targetIndex], next[index]]
    return next
  }

  let changed = false
  const next = nodes.map((node) => {
    const nextChildren = node.children
      ? moveNodeTree(node.children, id, offset)
      : node.children
    const nextBranches = mapBranchesShared(node.branches, (branchNodes) =>
      moveNodeTree(branchNodes, id, offset)
    )
    if (nextChildren !== node.children || nextBranches !== node.branches) {
      changed = true
      return { ...node, children: nextChildren, branches: nextBranches }
    }
    return node
  })
  return changed ? next : nodes
}

export function duplicateNodeTree(source: ApprovalNode): ApprovalNode {
  const copy = cloneDeep(source)
  const renewNodeIds = (node: ApprovalNode, isRoot = false): ApprovalNode => ({
    ...node,
    id: createId(node.type),
    title: isRoot ? `${source.title} 副本` : node.title,
    required: false,
    config: {
      ...node.config,
      assignee: {
        ...node.config.assignee,
        rules: node.config.assignee.rules.map((rule) => ({
          ...rule,
          id: createId('assignee'),
        })),
      },
      nodeActions: node.config.nodeActions.map((action) => ({
        ...action,
        id: createId('hook'),
      })),
    },
    children: node.children?.map((child) => renewNodeIds(child)),
    branches: node.branches?.map((branch) => ({
      ...branch,
      id: createId('branch'),
      conditionGroups: branch.conditionGroups.map((group) => ({
        ...group,
        id: createId('group'),
        rules: group.rules.map((rule) => ({
          ...rule,
          id: createId('rule'),
        })),
      })),
      nodes: branch.nodes.map((child) => renewNodeIds(child)),
    })),
  })

  return renewNodeIds(copy, true)
}
