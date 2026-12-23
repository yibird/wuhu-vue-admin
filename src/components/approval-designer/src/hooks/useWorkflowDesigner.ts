import { computed, shallowRef, toValue, watch } from 'vue'
import { message } from 'antdv-next'
import { approvalPalette } from '../data'
import type { MaybeRefOrGetter } from 'vue'
import type {
  ApprovalPaletteItem,
  ApprovalSimulationInput,
  ApprovalSimulationStep,
  ApprovalTemplateItem,
  ApprovalUserRef,
  ApprovalValidationIssue,
  ApprovalWorkflowSchema,
  ApprovalWorkflowSettings,
} from '../types'
import { cloneSchema, collectNodes } from '../utils/node-tree'
import { parseApprovalWorkflowSchema } from '../utils/schema'
import { createSimulationSteps } from '../utils/simulation'
import { validateApprovalWorkflow } from '../utils/validation'
import { useApprovalNodeMutations } from './useNodeMutations'

interface ReplaceSchemaOptions {
  /**
   * @desc 替换 schema 后是否回写源码编辑器内容
   * @default true
   */
  syncSource?: boolean
  /**
   * @desc 替换 schema 后是否触发 onChange 回调
   * @default true
   */
  emitChange?: boolean
  /**
   * @desc 替换后选中的节点 id
   */
  selectedNodeId?: string
}

export interface UseApprovalWorkflowDesignerOptions {
  /**
   * @desc 初始审批流 Schema
   */
  initialSchema: ApprovalWorkflowSchema
  /**
   * @desc 可选择的用户列表
   */
  users?: MaybeRefOrGetter<readonly ApprovalUserRef[] | undefined>
  /**
   * @desc 流程模板
   */
  templates?: MaybeRefOrGetter<readonly ApprovalTemplateItem[] | undefined>
  /**
   * @desc 节点面板
   */
  palette?: MaybeRefOrGetter<readonly ApprovalPaletteItem[] | undefined>
  /**
   * @desc 初始选中节点
   */
  initialSelectedNodeId?: string
  /**
   * @desc schema 变化回调
   */
  onChange?: (schema: ApprovalWorkflowSchema) => void
  /**
   * @desc 校验结果回调
   */
  onValidate?: (result: {
    valid: boolean
    issues: ApprovalValidationIssue[]
  }) => void
}

export function useApprovalWorkflowDesigner(
  options: UseApprovalWorkflowDesignerOptions
) {
  const schema = shallowRef(cloneSchema(options.initialSchema))
  const selectedNodeId = shallowRef(
    options.initialSelectedNodeId ??
      collectNodes(schema.value.nodes)[1]?.id ??
      schema.value.nodes[0]?.id ??
      ''
  )
  const sourcePanelOpen = shallowRef(false)
  const sourceCode = shallowRef('')
  const sourceError = shallowRef('')
  const simulationInput = shallowRef<ApprovalSimulationInput>({
    applicant: '张敏',
    department: '销售一部',
    initiatorRole: '普通员工',
    formValues: {
      amount: 6800,
      leaveDays: 4,
      assetType: '办公设备',
    },
  })
  const simulationSteps = shallowRef<ApprovalSimulationStep[]>([])
  const validationIssues = shallowRef<ApprovalValidationIssue[]>([])

  const simulatedNodeStatusMap = computed(() => {
    const map = new Map<string, ApprovalSimulationStep['status']>()
    for (const step of simulationSteps.value) {
      map.set(step.nodeId, step.status)
    }
    return map
  })

  const simulatedBranchIds = computed(() => {
    const set = new Set<string>()
    for (const step of simulationSteps.value) {
      if (step.branchId) set.add(step.branchId)
    }
    return set
  })

  const users = computed(() => toValue(options.users) ?? [])
  const templates = computed(() => toValue(options.templates) ?? [])
  const palette = computed(() => toValue(options.palette) ?? approvalPalette)

  const flatNodes = computed(() => collectNodes(schema.value.nodes))
  const selectedNode = computed(() =>
    flatNodes.value.find((node) => node.id === selectedNodeId.value)
  )
  const stats = computed(() => {
    const nodes = flatNodes.value
    return {
      nodeCount: nodes.length,
      issueCount: validationIssues.value.filter(
        (issue) => issue.level === 'error'
      ).length,
    }
  })

  function syncSource() {
    sourceCode.value = JSON.stringify(schema.value, null, 2)
  }

  let suppressNextSourceSync = false
  let suppressNextEmit = false

  watch(schema, (next) => {
    if (sourcePanelOpen.value && !suppressNextSourceSync) {
      syncSource()
    }
    const shouldEmit = !suppressNextEmit
    suppressNextSourceSync = false
    suppressNextEmit = false
    if (shouldEmit) options.onChange?.(next)
  })

  const {
    addBranch,
    addNodeAfter,
    addNodeFromPalette,
    duplicateNode,
    moveNode,
    removeNode,
    updateBranch,
    updateNode,
    updateNodeConfig,
  } = useApprovalNodeMutations({
    schema,
    flatNodes,
    selectedNodeId,
  })

  function replaceSchema(
    nextSchema: ApprovalWorkflowSchema,
    {
      syncSource: shouldSyncSource = true,
      emitChange = true,
      selectedNodeId: nextSelectedNodeId,
    }: ReplaceSchemaOptions = {}
  ) {
    suppressNextSourceSync = !shouldSyncSource
    suppressNextEmit = !emitChange
    schema.value = cloneSchema(nextSchema)
    selectedNodeId.value =
      nextSelectedNodeId ??
      collectNodes(schema.value.nodes)[1]?.id ??
      schema.value.nodes[0]?.id ??
      ''
  }

  function setSchema(
    nextSchema: ApprovalWorkflowSchema,
    replaceOptions: ReplaceSchemaOptions = {}
  ) {
    replaceSchema(nextSchema, replaceOptions)
  }

  function getSchema() {
    return cloneSchema(schema.value)
  }

  function selectNode(id: string) {
    selectedNodeId.value = id
  }

  function updateSettings(patch: Partial<ApprovalWorkflowSettings>) {
    schema.value = {
      ...schema.value,
      settings: {
        ...schema.value.settings,
        ...patch,
      },
    }
  }

  function applyTemplate(templateId: string) {
    const template = templates.value.find((item) => item.id === templateId)
    if (!template) return
    replaceSchema({
      ...schema.value,
      settings: {
        ...schema.value.settings,
        name: template.title,
        description: template.description,
        state: 'draft',
      },
      nodes: template.nodes,
    })
  }

  function validateWorkflow() {
    const result = validateApprovalWorkflow(schema.value, flatNodes.value)
    validationIssues.value = result.issues
    options.onValidate?.(result)
    return result.valid
  }

  function runSimulation() {
    simulationSteps.value = createSimulationSteps(
      schema.value.nodes,
      simulationInput.value,
      schema.value.extensions.approvalMatrix
    )
    message.success(
      `模拟完成，共命中 ${simulationSteps.value.length} 个流程节点`
    )
  }

  function clearSimulation() {
    simulationSteps.value = []
  }

  function toggleSourcePanel() {
    sourcePanelOpen.value = !sourcePanelOpen.value
    if (sourcePanelOpen.value) syncSource()
  }

  function handleSourceChange(value: string) {
    sourceCode.value = value
    const result = parseApprovalWorkflowSchema(value)
    if (!result.schema) {
      sourceError.value = result.error ?? 'Schema 解析失败'
      return
    }
    replaceSchema(result.schema, { syncSource: false })
    sourceError.value = ''
  }

  async function copySchema() {
    syncSource()
    if (!navigator.clipboard?.writeText) {
      message.error('当前环境不支持剪贴板，请手动复制 Schema')
      return
    }
    try {
      await navigator.clipboard.writeText(sourceCode.value)
      message.success('审批流 Schema 已复制')
    } catch {
      message.error('复制失败，请手动复制 Schema')
    }
  }

  function downloadSchema() {
    syncSource()
    const blob = new Blob([sourceCode.value], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${schema.value.settings.name || 'approval-workflow'}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return {
    flatNodes,
    palette,
    schema,
    selectedNode,
    selectedNodeId,
    simulationInput,
    simulationSteps,
    simulatedBranchIds,
    simulatedNodeStatusMap,
    sourceCode,
    sourceError,
    sourcePanelOpen,
    stats,
    templates,
    users,
    validationIssues,
    addBranch,
    addNodeAfter,
    addNodeFromPalette,
    applyTemplate,
    clearSimulation,
    copySchema,
    downloadSchema,
    duplicateNode,
    getSchema,
    handleSourceChange,
    moveNode,
    removeNode,
    runSimulation,
    selectNode,
    setSchema,
    toggleSourcePanel,
    updateBranch,
    updateNode,
    updateNodeConfig,
    updateSettings,
    validateWorkflow,
  }
}
