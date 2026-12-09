/**
 * 审批流设计器
 *
 * 树形审批节点、条件/并行分支、审批人配置、字段权限、超时转交、
 * 模拟校验与 Schema 编辑。组件较重,统一按需加载。
 */
export const ApprovalDesigner = defineAsyncComponent(
  () => import('./src/index.vue')
)

export {
  approvalFormFields,
  approvalPalette,
  createApprovalNode,
  createAssigneeRule,
  createDefaultApprovalExtensions,
  createDefaultApprovalFormSchema,
  createDefaultApprovalMatrix,
  createDefaultNodeRoutingPolicy,
  createDefaultSerialNumberConfig,
  createEmptyApprovalSchema,
  createNodeConfig,
  DEFAULT_APPROVAL_MATRIX_ROLES,
  FORM_SCHEMA_URI,
  FORM_SCHEMA_VERSION,
  formatSerialNumberPreview,
  SYSTEM_CONDITION_FIELD_KEYS,
  SYSTEM_CONDITION_FIELDS,
  WORKFLOW_SCHEMA_URI,
} from './src/data'
export { APPROVAL_WORKFLOW_SELECTORS } from './src/constants'
export { getAssigneeLabel } from './src/utils/assignee'
export { collectNodes, updateNodeTree } from './src/utils/node-tree'
export { validateApprovalWorkflow } from './src/utils/validation'
export { formatBranchSummary } from './src/components/nodes/node-formatters'
export type {
  ApprovalActionKey,
  ApprovalAddSignMode,
  ApprovalAssigneeConfig,
  ApprovalAssigneeMode,
  ApprovalAssigneeRule,
  ApprovalAutomationAction,
  ApprovalAutomationTrigger,
  ApprovalAutomationType,
  ApprovalBranch,
  ApprovalConditionGroup,
  ApprovalConditionRule,
  ApprovalDataPermission,
  ApprovalExceptionPolicy,
  ApprovalFieldPermission,
  ApprovalFormField,
  ApprovalFormFieldType,
  ApprovalFormSchema,
  ApprovalGlobalTimeoutSettings,
  ApprovalInitiationRules,
  ApprovalMatrixRow,
  ApprovalMultiMode,
  ApprovalNode,
  ApprovalNodeActionTiming,
  ApprovalNodeConfig,
  ApprovalNodeHookAction,
  ApprovalNodeHookActionType,
  ApprovalNodeRoutingPolicy,
  ApprovalNodeType,
  ApprovalNotificationSettings,
  ApprovalPaletteItem,
  ApprovalPublishState,
  ApprovalRevokePolicy,
  ApprovalRollbackResubmitMode,
  ApprovalRollbackTarget,
  ApprovalSimulationInput,
  ApprovalSimulationStep,
  ApprovalSubformPermission,
  ApprovalTemplateItem,
  ApprovalTimeoutRule,
  ApprovalUserRef,
  ApprovalValidationIssue,
  ApprovalValidationLevel,
  ApprovalWorkflowExtensions,
  ApprovalWorkflowSchema,
  ApprovalWorkflowSettings,
  ConditionOperator,
  EmptyApproverStrategy,
  FieldPermissionMode,
  FormFieldState,
  FormFieldValidation,
  FormGridSpan,
  FormLayoutConfig,
  FormLinkageAction,
  FormLinkageCondition,
  FormLinkageEffect,
  FormLinkageOperator,
  FormLinkageRule,
  FormNodeLayout,
  FormNodeSchema,
  FormOptionItem,
  FormSerialNumberConfig,
  FormValidationPreset,
} from './src/types'
