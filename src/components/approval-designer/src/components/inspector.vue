<template>
  <section
    class="min-h-0 min-w-0 grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-8 b-1-secondary bg-container shadow-xs"
    :data-testid="APPROVAL_WORKFLOW_SELECTORS.inspector"
  >
    <header class="border-b border-regular px-12 py-10">
      <h2 class="m-0 text-14px font-800 text-primary">节点属性</h2>
      <p class="m-0 mt-3 text-12px text-secondary">
        审批人、流转策略、附加动作、字段权限与条件分支
      </p>
    </header>

    <div
      v-if="node"
      class="min-h-0 p-12 w-full h-full overflow-x-hidden overflow-y-auto"
    >
      <div :class="readonly ? 'pointer-events-none' : ''">
        <!-- 基础名称与说明 -->
        <div class="grid gap-10">
          <label class="block text-12px text-secondary">
            节点名称
            <a-input
              class="mt-5"
              :value="node.title"
              @update:value="updateNodeTitle"
            />
          </label>
          <label class="block text-12px text-secondary">
            节点说明
            <a-textarea
              class="mt-5"
              :auto-size="{ minRows: 2, maxRows: 4 }"
              :value="node.description"
              @update:value="updateNodeDescription"
            />
          </label>
        </div>

        <div class="my-12 h-1px bg-border" />

        <!-- 抄送节点专属配置 -->
        <div
          v-if="node.type === 'cc'"
          class="rounded-7 bg-fill p-10 grid gap-8"
        >
          <strong class="text-12px text-primary">抄送接收人</strong>
          <a-select
            size="small"
            mode="multiple"
            :max-tag-count="3"
            placeholder="选择抄送成员"
            :options="userOptions"
            :value="node.config.ccUsers.map((u) => u.id)"
            @change="updateCcUsers"
          />
        </div>

        <!-- 审批 / 办理等执行节点配置 -->
        <div
          v-else-if="
            node.type !== 'start' &&
            node.type !== 'end' &&
            node.type !== 'condition'
          "
          class="grid gap-10"
        >
          <NodeAssigneePanel
            :assignee="node.config.assignee"
            :users="users"
            :form-fields="formFields"
            :approval-matrix="approvalMatrix"
            @update="updateAssigneeConfig"
          />

          <div class="rounded-7 bg-fill p-10">
            <strong class="text-12px text-primary">允许动作</strong>
            <a-checkbox-group
              class="mt-8 flex flex-wrap gap-8 text-12px"
              :options="actionOptions"
              :value="node.config.actions"
              @change="updateActions"
            />
          </div>

          <NodeRoutingPanel
            :routing="node.config.routing"
            :actions="node.config.actions"
            @update="updateRoutingPolicy"
          />

          <div class="rounded-7 bg-fill p-10">
            <div class="flex items-center justify-between gap-8">
              <strong class="text-12px text-primary">超时督办</strong>
              <a-checkbox
                :checked="node.config.timeout.enabled"
                @update:checked="updateTimeoutEnabled"
              >
                启用
              </a-checkbox>
            </div>
            <div class="mt-8 grid grid-cols-2 gap-8">
              <label class="block text-12px text-secondary">
                超时小时
                <a-input-number
                  size="small"
                  class="mt-5 w-full"
                  :min="1"
                  :value="node.config.timeout.hours"
                  @update:value="updateTimeoutHours"
                />
              </label>
              <label class="block text-12px text-secondary">
                提醒间隔
                <a-input-number
                  size="small"
                  class="mt-5 w-full"
                  :min="1"
                  :value="node.config.timeout.remindEveryHours"
                  @update:value="updateTimeoutRemindEveryHours"
                />
              </label>
            </div>
          </div>
        </div>

        <!-- 条件节点嵌套分支配置 -->
        <BranchConditionsPanel
          v-if="node.type === 'condition'"
          :branches="node.branches ?? []"
          :form-fields="formFields"
          @add-branch="handleAddBranch"
          @update-branch="handleUpdateBranch"
        />

        <!-- 节点前后附加动作（发起、审批、办理节点均支持） -->
        <NodeActionsPanel
          v-if="
            node.type === 'start' ||
            node.type === 'approver' ||
            node.type === 'handler'
          "
          :actions="node.config.nodeActions"
          :form-fields="formFields"
          @update="updateNodeActions"
        />

        <!-- 节点级字段权限（含明细表增删行权限） -->
        <FieldPermissions
          v-if="node.type !== 'end' && node.type !== 'condition'"
          :fields="node.config.fieldPermissions"
          :form-fields="formFields"
          :options="fieldPermissionOptions"
          @replace="replaceFieldPermissions"
        />
      </div>
    </div>

    <div v-else class="p-18 text-center text-13px text-secondary">
      请选择画布节点后编辑审批规则。
    </div>
  </section>
</template>

<script setup lang="ts">
import { APPROVAL_WORKFLOW_SELECTORS } from '../constants'
import { useApprovalInspectorActions } from '../hooks'
import BranchConditionsPanel from './branch-conditions-panel.vue'
import FieldPermissions from './field-permissions.vue'
import NodeActionsPanel from './node-actions-panel.vue'
import NodeAssigneePanel from './node-assignee-panel.vue'
import NodeRoutingPanel from './node-routing-panel.vue'
import type {
  ApprovalAssigneeConfig,
  ApprovalBranch,
  ApprovalFieldPermission,
  ApprovalFormField,
  ApprovalMatrixRow,
  ApprovalNode,
  ApprovalNodeConfig,
  ApprovalNodeHookAction,
  ApprovalNodeRoutingPolicy,
  ApprovalUserRef,
  FieldPermissionMode,
} from '../types'

const props = withDefaults(
  defineProps<{
    node?: ApprovalNode
    users: readonly ApprovalUserRef[]
    formFields?: readonly ApprovalFormField[]
    approvalMatrix?: readonly ApprovalMatrixRow[]
    readonly?: boolean
  }>(),
  {
    formFields: () => [],
    approvalMatrix: () => [],
    readonly: false,
  }
)

const emits = defineEmits<{
  addBranch: [nodeId: string]
  updateBranch: [
    nodeId: string,
    branchId: string,
    patch: Partial<ApprovalBranch>,
  ]
  updateConfig: [id: string, patch: Partial<ApprovalNodeConfig>]
  updateNode: [id: string, patch: Partial<ApprovalNode>]
}>()

const actionOptions = [
  { label: '同意', value: 'agree' },
  { label: '拒绝', value: 'reject' },
  { label: '转交', value: 'transfer' },
  { label: '加签', value: 'addSigner' },
  { label: '退回', value: 'rollback' },
  { label: '评论', value: 'comment' },
] as const

const fieldPermissionOptions: { label: string; value: FieldPermissionMode }[] =
  [
    { label: '只读', value: 'readonly' },
    { label: '可编辑', value: 'editable' },
    { label: '隐藏', value: 'hidden' },
  ]

const userOptions = computed(() =>
  props.users.map((user) => ({
    label: user.dept ? `${user.name} / ${user.dept}` : user.name,
    value: user.id,
  }))
)

function updateAssigneeConfig(assignee: ApprovalAssigneeConfig) {
  const node = props.node
  if (!node) return
  emits('updateConfig', node.id, { assignee })
}

function updateCcUsers(ids: unknown) {
  const node = props.node
  if (!node || !Array.isArray(ids)) return
  const map = new Map(props.users.map((u) => [u.id, u]))
  emits('updateConfig', node.id, {
    ccUsers: ids
      .map((id) => map.get(String(id)))
      .filter((u): u is ApprovalUserRef => Boolean(u)),
  })
}

function updateRoutingPolicy(routing: ApprovalNodeRoutingPolicy) {
  const node = props.node
  if (!node) return
  emits('updateConfig', node.id, { routing })
}

function updateNodeActions(nodeActions: ApprovalNodeHookAction[]) {
  const node = props.node
  if (!node) return
  emits('updateConfig', node.id, { nodeActions })
}

function replaceFieldPermissions(fieldPermissions: ApprovalFieldPermission[]) {
  const node = props.node
  if (!node) return
  emits('updateConfig', node.id, { fieldPermissions })
}

function handleAddBranch() {
  const node = props.node
  if (!node) return
  emits('addBranch', node.id)
}

function handleUpdateBranch(branchId: string, patch: Partial<ApprovalBranch>) {
  const node = props.node
  if (!node) return
  emits('updateBranch', node.id, branchId, patch)
}

const {
  updateActions,
  updateNodeDescription,
  updateNodeTitle,
  updateTimeoutEnabled,
  updateTimeoutHours,
  updateTimeoutRemindEveryHours,
} = useApprovalInspectorActions(() => props.node, {
  updateConfig: (id, patch) => emits('updateConfig', id, patch),
  updateNode: (id, patch) => emits('updateNode', id, patch),
})
</script>
