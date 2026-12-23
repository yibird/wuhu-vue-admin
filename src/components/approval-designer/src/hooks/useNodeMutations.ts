import type { ComputedRef, ShallowRef } from 'vue'
import { createApprovalNode } from '../data'
import type {
  ApprovalBranch,
  ApprovalNode,
  ApprovalNodeConfig,
  ApprovalNodeType,
  ApprovalPaletteItem,
  ApprovalWorkflowSchema,
} from '../types'
import {
  createId,
  duplicateNodeTree,
  insertNodeAfter,
  moveNodeTree,
  removeNodeTree,
  updateNodeTree,
} from '../utils/node-tree'

interface UseApprovalNodeMutationsOptions {
  schema: ShallowRef<ApprovalWorkflowSchema>
  flatNodes: ComputedRef<ApprovalNode[]>
  selectedNodeId: ShallowRef<string>
}

function createDefaultConditionBranches(): ApprovalBranch[] {
  return [
    {
      id: createId('branch'),
      title: '条件 1',
      priority: 1,
      conditionGroups: [
        {
          id: createId('group'),
          logic: 'and',
          rules: [
            {
              id: createId('rule'),
              field: 'amount',
              label: '报销金额',
              operator: 'gte',
              value: '5000',
            },
          ],
        },
      ],
      nodes: [createApprovalNode('approver', '条件审批人')],
    },
    {
      id: createId('branch'),
      title: '默认条件',
      priority: 99,
      conditionGroups: [],
      nodes: [createApprovalNode('cc', '默认抄送')],
    },
  ]
}

export function useApprovalNodeMutations({
  schema,
  flatNodes,
  selectedNodeId,
}: UseApprovalNodeMutationsOptions) {
  function addNodeAfter(targetId: string, type: ApprovalNodeType) {
    const nextNode = createApprovalNode(type)
    if (type === 'condition') {
      nextNode.branches = createDefaultConditionBranches()
    }

    schema.value = {
      ...schema.value,
      nodes: insertNodeAfter(schema.value.nodes, targetId, nextNode),
    }
    selectedNodeId.value = nextNode.id
  }

  function addNodeFromPalette(item: ApprovalPaletteItem) {
    const anchorId =
      schema.value.nodes.find((node) => node.id === selectedNodeId.value)?.id ??
      schema.value.nodes[0]?.id
    if (!anchorId) return

    addNodeAfter(anchorId, item.type)
  }

  function duplicateNode(id: string) {
    const source = flatNodes.value.find((node) => node.id === id)
    if (!source || source.required) return
    const copiedNode = duplicateNodeTree(source)
    schema.value = {
      ...schema.value,
      nodes: insertNodeAfter(schema.value.nodes, id, copiedNode),
    }
    selectedNodeId.value = copiedNode.id
  }

  function moveNode(id: string, offset: -1 | 1) {
    const node = flatNodes.value.find((item) => item.id === id)
    if (!node || node.required) return

    const nextNodes = moveNodeTree(schema.value.nodes, id, offset)
    if (nextNodes === schema.value.nodes) return

    schema.value = { ...schema.value, nodes: nextNodes }
  }

  function removeNode(id: string) {
    schema.value = {
      ...schema.value,
      nodes: removeNodeTree(schema.value.nodes, id),
    }
    if (selectedNodeId.value === id) {
      selectedNodeId.value = flatNodes.value[0]?.id ?? ''
    }
  }

  function updateNode(id: string, patch: Partial<ApprovalNode>) {
    schema.value = {
      ...schema.value,
      nodes: updateNodeTree(schema.value.nodes, id, (node) => ({
        ...node,
        ...patch,
      })),
    }
  }

  function updateNodeConfig(id: string, patch: Partial<ApprovalNodeConfig>) {
    schema.value = {
      ...schema.value,
      nodes: updateNodeTree(schema.value.nodes, id, (node) => ({
        ...node,
        config: {
          ...node.config,
          ...patch,
        },
      })),
    }
  }

  function updateBranch(
    nodeId: string,
    branchId: string,
    patch: Partial<ApprovalBranch>
  ) {
    schema.value = {
      ...schema.value,
      nodes: updateNodeTree(schema.value.nodes, nodeId, (node) => ({
        ...node,
        branches: node.branches?.map((branch) =>
          branch.id === branchId ? { ...branch, ...patch } : branch
        ),
      })),
    }
  }

  function addBranch(nodeId: string) {
    schema.value = {
      ...schema.value,
      nodes: updateNodeTree(schema.value.nodes, nodeId, (node) => ({
        ...node,
        branches: [
          ...(node.branches ?? []),
          {
            id: createId('branch'),
            title: `条件 ${(node.branches?.length ?? 0) + 1}`,
            priority: (node.branches?.length ?? 0) + 1,
            conditionGroups: [],
            nodes: [createApprovalNode('approver', '分支审批人')],
          },
        ],
      })),
    }
  }

  return {
    addBranch,
    addNodeAfter,
    addNodeFromPalette,
    duplicateNode,
    moveNode,
    removeNode,
    updateBranch,
    updateNode,
    updateNodeConfig,
  }
}
