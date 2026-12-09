<template>
  <section class="grid gap-12 xl:grid-cols-2">
    <!-- 节点级表单字段权限矩阵（泛微 OA 风格：按实际流程节点配置字段与明细表行权限） -->
    <article class="rounded-10 b-1-secondary bg-container p-14 xl:col-span-2">
      <header class="mb-12 flex flex-wrap items-center justify-between gap-8">
        <div class="min-w-0 flex-1">
          <h2 class="m-0 text-sm text-main font-700">节点字段权限矩阵</h2>
          <p class="m-0 mt-2 text-xs text-secondary">
            按流程具体节点配置表单字段的只读、编辑、隐藏与必填权限（明细子表支持行增删控制），与流程设计器实时同步
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-6">
          <a-select
            v-model:value="activeNodeId"
            class="min-w-180"
            :options="nodeSelectOptions"
            placeholder="选择流程节点"
          />
          <a-button
            v-for="preset in batchModePresets"
            :key="preset.mode"
            :disabled="!activeNode || permissionFields.length === 0"
            @click="applyBatchNodePermission(preset.mode)"
          >
            {{ preset.label }}
          </a-button>
        </div>
      </header>

      <a-empty
        v-if="permissionFields.length === 0"
        description="请先在「表单设计」中添加字段"
      />
      <a-empty
        v-else-if="!activeNode"
        description="请先在「流程设计」中添加节点"
      />
      <div
        v-else
        class="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
      >
        <div
          v-for="entry in resolvedPermissionRows"
          :key="entry.field.key"
          class="rounded-8 b-1-secondary/70 bg-fill/55 px-10 py-8"
        >
          <div
            class="grid grid-cols-[minmax(0,1fr)_96px_78px] items-center gap-6"
          >
            <div class="min-w-0 flex items-center gap-6">
              <span class="truncate text-xs text-main font-500">
                {{ entry.field.label }}
              </span>
              <a-tag v-if="entry.isSubform" color="blue" class="m-0!">
                明细表
              </a-tag>
            </div>
            <a-select
              :options="fieldPermissionOptions"
              :value="entry.perm.mode"
              @change="
                (value: unknown) =>
                  updateNodeFieldPermission(entry.field.key, {
                    mode: value as FieldPermissionMode,
                    ...(value !== 'editable' ? { required: false } : {}),
                  })
              "
            />
            <span
              class="flex items-center justify-end gap-4 text-xs text-secondary whitespace-nowrap"
              :class="{
                'opacity-45': entry.perm.mode !== 'editable',
              }"
            >
              必填
              <a-switch
                :disabled="entry.perm.mode !== 'editable'"
                :checked="entry.perm.required"
                @update:checked="
                  (checked: boolean) =>
                    updateNodeFieldPermission(entry.field.key, {
                      required: checked,
                    })
                "
              />
            </span>
          </div>

          <div
            v-if="entry.isSubform && entry.perm.mode === 'editable'"
            class="mt-6 flex flex-wrap items-center gap-12 b-t-1-secondary/60 pt-6 text-11px text-secondary"
          >
            <a-checkbox
              :checked="entry.subform.allowAdd"
              @update:checked="
                (checked: boolean) =>
                  updateSubformPermission(entry.field.key, {
                    allowAdd: checked,
                  })
              "
            >
              允许增行
            </a-checkbox>
            <a-checkbox
              :checked="entry.subform.allowDelete"
              @update:checked="
                (checked: boolean) =>
                  updateSubformPermission(entry.field.key, {
                    allowDelete: checked,
                  })
              "
            >
              允许删行
            </a-checkbox>
            <a-checkbox
              :checked="entry.subform.requireAtLeastOne"
              @update:checked="
                (checked: boolean) =>
                  updateSubformPermission(entry.field.key, {
                    requireAtLeastOne: checked,
                  })
              "
            >
              至少填写 1 行
            </a-checkbox>
          </div>
        </div>
      </div>
    </article>

    <!-- 部门 × 角色 审批矩阵（泛微 OA 核心选人能力） -->
    <article class="rounded-10 b-1-secondary bg-container p-14 xl:col-span-2">
      <header class="mb-12 flex flex-wrap items-center gap-8">
        <div class="min-w-0 flex-1">
          <h2 class="m-0 text-sm text-main font-700">
            审批矩阵（部门 × 角色）
          </h2>
          <p class="m-0 mt-2 text-xs text-secondary">
            在流程审批节点选择「审批矩阵」选人规则时，将自动按单据/发起人部门与矩阵角色匹配对应审批人（部门填
            * 表示全局兜底）
          </p>
        </div>
        <a-button @click="addMatrixRow">
          <template #icon><Icon name="i-lucide:plus" /></template>
          新增矩阵行
        </a-button>
      </header>

      <a-empty
        v-if="approvalMatrix.length === 0"
        description="暂无审批矩阵配置"
      />
      <div v-else class="grid gap-8">
        <div
          v-for="(row, index) in approvalMatrix"
          :key="row.id"
          class="grid items-center gap-8 rounded-7 b-1-secondary bg-fill/55 p-10 md:grid-cols-[160px_150px_minmax(0,1fr)_32px]"
        >
          <a-input
            placeholder="部门名称（* 兜底）"
            :value="row.department"
            @update:value="
              (v: string) => updateMatrixRow(index, { department: String(v) })
            "
          />
          <a-select
            :options="matrixRoleOptions"
            :value="row.role"
            @change="
              (v: unknown) => updateMatrixRow(index, { role: String(v) })
            "
          />
          <a-select
            mode="multiple"
            :max-tag-count="3"
            placeholder="选择命中的审批人"
            :options="userOptions"
            :value="row.approvers.map((u) => u.id)"
            @change="
              (ids: unknown) => updateMatrixApprovers(index, ids as string[])
            "
          />
          <a-button danger type="text" @click="removeMatrixRow(index)">
            <Icon name="i-lucide:trash-2" :size="14" />
          </a-button>
        </div>
      </div>
    </article>

    <!-- 消息通知 -->
    <article class="rounded-10 b-1-secondary bg-container p-14">
      <header class="mb-12">
        <h2 class="m-0 text-sm text-main font-700">消息通知</h2>
        <p class="m-0 mt-2 text-xs text-secondary">
          选择通知渠道与需要触发的流程事件
        </p>
      </header>

      <label class="block text-xs text-secondary">
        通知渠道
        <a-select
          mode="multiple"
          class="mt-6 w-full"
          :options="channelOptions"
          :value="extensions.notifications.channels"
          @change="
            (value: unknown) =>
              patchNotifications({
                channels: value as string[],
              })
          "
        />
      </label>

      <div class="mt-12 grid grid-cols-2 gap-8">
        <span
          v-for="item in notificationEvents"
          :key="item.key"
          class="flex items-center justify-between gap-8 rounded-7 bg-fill px-9 py-7 text-xs text-secondary"
        >
          {{ item.label }}
          <a-switch
            :checked="extensions.notifications[item.key]"
            @update:checked="
              (checked: boolean) => patchNotifications({ [item.key]: checked })
            "
          />
        </span>
      </div>
    </article>

    <!-- 时限与超时 -->
    <article class="rounded-10 b-1-secondary bg-container p-14">
      <header class="mb-12 flex items-center justify-between gap-8">
        <div>
          <h2 class="m-0 text-sm text-main font-700">时限与超时处理</h2>
          <p class="m-0 mt-2 text-xs text-secondary">
            节点默认审批时限，可在流程节点中单独覆盖
          </p>
        </div>
        <a-switch
          :checked="extensions.timeout.enabled"
          @update:checked="
            (checked: boolean) => patchTimeout({ enabled: checked })
          "
        />
      </header>

      <div class="grid grid-cols-2 gap-8">
        <label class="block text-xs text-secondary">
          审批时限（小时）
          <a-input-number
            class="mt-6 w-full"
            :min="1"
            :value="extensions.timeout.hours"
            @update:value="
              (value: number | null) => patchTimeout({ hours: value ?? 1 })
            "
          />
        </label>
        <label class="block text-xs text-secondary">
          提醒间隔（小时）
          <a-input-number
            class="mt-6 w-full"
            :min="1"
            :value="extensions.timeout.remindEveryHours"
            @update:value="
              (value: number | null) =>
                patchTimeout({ remindEveryHours: value ?? 1 })
            "
          />
        </label>
      </div>

      <label class="mt-10 block text-xs text-secondary">
        超时升级
        <a-select
          class="mt-6 w-full"
          :options="timeoutEscalationOptions"
          :value="extensions.timeout.escalation"
          @change="
            (value: unknown) =>
              patchTimeout({
                escalation:
                  value as ApprovalGlobalTimeoutSettings['escalation'],
              })
          "
        />
      </label>
    </article>

    <!-- 异常处理 -->
    <article class="rounded-10 b-1-secondary bg-container p-14">
      <header class="mb-12">
        <h2 class="m-0 text-sm text-main font-700">异常处理</h2>
        <p class="m-0 mt-2 text-xs text-secondary">
          无审批人、重复审批人与节点执行失败时的兜底策略
        </p>
      </header>

      <div class="grid gap-10">
        <label class="block text-xs text-secondary">
          审批人为空
          <a-select
            class="mt-6 w-full"
            :options="emptyApproverOptions"
            :value="extensions.exception.emptyApprover"
            @change="
              (value: unknown) =>
                patchException({
                  emptyApprover:
                    value as ApprovalExceptionPolicy['emptyApprover'],
                })
            "
          />
        </label>
        <label class="block text-xs text-secondary">
          重复审批人
          <a-select
            class="mt-6 w-full"
            :options="duplicateApproverOptions"
            :value="extensions.exception.duplicateApprover"
            @change="
              (value: unknown) =>
                patchException({
                  duplicateApprover:
                    value as ApprovalExceptionPolicy['duplicateApprover'],
                })
            "
          />
        </label>
        <label class="block text-xs text-secondary">
          节点执行失败
          <a-select
            class="mt-6 w-full"
            :options="nodeFailureOptions"
            :value="extensions.exception.nodeFailure"
            @change="
              (value: unknown) =>
                patchException({
                  nodeFailure: value as ApprovalExceptionPolicy['nodeFailure'],
                })
            "
          />
        </label>
      </div>
    </article>

    <!-- 发起与流转规则 -->
    <article class="rounded-10 b-1-secondary bg-container p-14">
      <header class="mb-12">
        <h2 class="m-0 text-sm text-main font-700">发起与流转规则</h2>
        <p class="m-0 mt-2 text-xs text-secondary">
          控制撤回、重新提交、催办与流程终止
        </p>
      </header>

      <div class="grid grid-cols-2 gap-8">
        <span
          v-for="item in initiationOptions"
          :key="item.key"
          class="flex items-center justify-between gap-8 rounded-7 bg-fill px-9 py-7 text-xs text-secondary"
        >
          {{ item.label }}
          <a-switch
            :checked="extensions.initiation[item.key]"
            @update:checked="
              (checked: boolean) => patchInitiation({ [item.key]: checked })
            "
          />
        </span>
      </div>

      <label class="mt-10 block text-xs text-secondary">
        最大重新提交次数
        <a-input-number
          class="mt-6 w-full"
          :min="1"
          :max="20"
          :value="extensions.initiation.maxResubmitCount"
          @update:value="
            (value: number | null) =>
              patchInitiation({ maxResubmitCount: value ?? 1 })
          "
        />
      </label>
    </article>

    <!-- 数据权限 -->
    <article class="rounded-10 b-1-secondary bg-container p-14">
      <header class="mb-12">
        <h2 class="m-0 text-sm text-main font-700">数据权限</h2>
        <p class="m-0 mt-2 text-xs text-secondary">
          控制审批实例的查询范围与管理权限
        </p>
      </header>

      <label class="block text-xs text-secondary">
        实例查询范围
        <a-select
          class="mt-6 w-full"
          :options="dataScopeOptions"
          :value="extensions.dataPermission.dataScope"
          @change="
            (value: unknown) =>
              patchDataPermission({
                dataScope: value as ApprovalDataPermission['dataScope'],
              })
          "
        />
      </label>

      <label class="mt-10 block text-xs text-secondary">
        流程管理员
        <a-select
          mode="multiple"
          class="mt-6 w-full"
          :max-tag-count="2"
          :options="userOptions"
          :value="extensions.dataPermission.adminUserIds"
          @change="
            (value: unknown) =>
              patchDataPermission({ adminUserIds: value as string[] })
          "
        />
      </label>
    </article>

    <!-- 自动化动作 -->
    <article class="rounded-10 b-1-secondary bg-container p-14 xl:col-span-2">
      <header class="mb-12 flex flex-wrap items-center gap-8">
        <div class="min-w-0 flex-1">
          <h2 class="m-0 text-sm text-main font-700">全局自动化动作</h2>
          <p class="m-0 mt-2 text-xs text-secondary">
            配置流程开始、节点完成、流程结束时触发的全局业务动作；单节点精细动作请在「流程设计」节点面板中配置
          </p>
        </div>
        <a-button @click="addAutomation">
          <template #icon><Icon name="i-lucide:plus" /></template>
          添加动作
        </a-button>
      </header>

      <a-empty
        v-if="extensions.automation.length === 0"
        description="暂无自动化动作"
      />

      <div v-else class="grid gap-9">
        <div
          v-for="(action, index) in extensions.automation"
          :key="action.id"
          class="grid items-center gap-8 rounded-7 b-1-secondary bg-fill p-10 md:grid-cols-[minmax(0,1fr)_120px_110px_minmax(0,1fr)_84px_32px]"
        >
          <a-input
            placeholder="动作名称"
            :value="action.name"
            @update:value="
              (value: string) =>
                updateAutomation(index, { name: String(value) })
            "
          />
          <a-select
            :options="automationTriggerOptions"
            :value="action.trigger"
            @change="
              (value: unknown) =>
                updateAutomation(index, {
                  trigger: value as ApprovalAutomationTrigger,
                })
            "
          />
          <a-select
            :options="automationTypeOptions"
            :value="action.type"
            @change="
              (value: unknown) =>
                updateAutomation(index, {
                  type: value as ApprovalAutomationType,
                })
            "
          />
          <a-input
            :placeholder="
              action.type === 'webhook' ? 'Webhook URL' : '目标状态值'
            "
            :value="action.target"
            @update:value="
              (value: string) =>
                updateAutomation(index, { target: String(value) })
            "
          />
          <span
            class="flex items-center justify-end gap-6 text-xs text-secondary"
          >
            启用
            <a-switch
              :checked="action.enabled"
              @update:checked="
                (checked: boolean) =>
                  updateAutomation(index, { enabled: checked })
              "
            />
          </span>
          <a-button danger type="text" @click="removeAutomation(index)">
            <Icon name="i-lucide:trash-2" :size="14" />
          </a-button>
        </div>
      </div>
    </article>
  </section>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import {
  collectNodes,
  DEFAULT_APPROVAL_MATRIX_ROLES,
  updateNodeTree,
} from '@/components/approval-designer'
import type {
  ApprovalAutomationAction,
  ApprovalAutomationTrigger,
  ApprovalAutomationType,
  ApprovalDataPermission,
  ApprovalExceptionPolicy,
  ApprovalFieldPermission,
  ApprovalGlobalTimeoutSettings,
  ApprovalMatrixRow,
  ApprovalSubformPermission,
  ApprovalUserRef,
  ApprovalWorkflowExtensions,
  ApprovalWorkflowSchema,
  FieldPermissionMode,
} from '@/components/approval-designer'

const props = defineProps<{
  schema: ApprovalWorkflowSchema
  users: readonly ApprovalUserRef[]
}>()

const emits = defineEmits<{
  'update:schema': [schema: ApprovalWorkflowSchema]
}>()

const extensions = computed(() => props.schema.extensions)

const permissionFields = computed(() =>
  props.schema.formFields.filter(
    (field) => field.type !== 'divider' && field.type !== 'alert'
  )
)

const configurableNodes = computed(() =>
  collectNodes(props.schema.nodes).filter(
    (node) =>
      node.type === 'start' ||
      node.type === 'approver' ||
      node.type === 'handler' ||
      node.type === 'cc'
  )
)

const activeNodeId = shallowRef<string>('')

watch(
  configurableNodes,
  (nodes) => {
    if (!nodes.some((n) => n.id === activeNodeId.value)) {
      activeNodeId.value = nodes[0]?.id ?? ''
    }
  },
  { immediate: true }
)

const activeNode = computed(() =>
  configurableNodes.value.find((node) => node.id === activeNodeId.value)
)

const nodeKindTag: Record<string, string> = {
  start: '发起',
  approver: '审批',
  handler: '办理',
  cc: '抄送',
}

const nodeSelectOptions = computed(() =>
  configurableNodes.value.map((node) => ({
    label: `[${nodeKindTag[node.type] ?? node.type}] ${node.title}`,
    value: node.id,
  }))
)

const batchModePresets: readonly {
  label: string
  mode: FieldPermissionMode
}[] = [
  { label: '全可编辑', mode: 'editable' },
  { label: '全只读', mode: 'readonly' },
  { label: '全隐藏', mode: 'hidden' },
]

const fieldPermissionOptions: { label: string; value: FieldPermissionMode }[] =
  [
    { label: '只读', value: 'readonly' },
    { label: '可编辑', value: 'editable' },
    { label: '隐藏', value: 'hidden' },
  ]

const DEFAULT_SUBFORM_PERM: ApprovalSubformPermission = {
  allowAdd: true,
  allowDelete: true,
  requireAtLeastOne: false,
}

const resolvedPermissionRows = computed(() => {
  const node = activeNode.value
  const savedMap = new Map(
    (node?.config.fieldPermissions ?? []).map((item) => [item.field, item])
  )
  const defaultMode: FieldPermissionMode =
    node?.type === 'start' ? 'editable' : 'readonly'

  return permissionFields.value.map((field) => {
    const saved = savedMap.get(field.key)
    const isSubform = field.type === 'subform'
    const subform: ApprovalSubformPermission = saved?.subform
      ? { ...DEFAULT_SUBFORM_PERM, ...saved.subform }
      : { ...DEFAULT_SUBFORM_PERM }
    const perm: ApprovalFieldPermission = saved
      ? {
          ...saved,
          label: field.label,
          ...(isSubform ? { subform } : {}),
        }
      : {
          field: field.key,
          label: field.label,
          mode: defaultMode,
          required: defaultMode === 'editable' ? field.required : false,
          ...(isSubform ? { subform } : {}),
        }
    return { field, perm, isSubform, subform }
  })
})

function commitActiveNodePermissions(
  nextPermissions: ApprovalFieldPermission[]
) {
  const targetId = activeNode.value?.id
  if (!targetId) return
  emits('update:schema', {
    ...props.schema,
    nodes: updateNodeTree(props.schema.nodes, targetId, (node) => ({
      ...node,
      config: {
        ...node.config,
        fieldPermissions: nextPermissions,
      },
    })),
  })
}

function updateNodeFieldPermission(
  fieldKey: string,
  patch: Partial<ApprovalFieldPermission>
) {
  commitActiveNodePermissions(
    resolvedPermissionRows.value.map((entry) =>
      entry.field.key === fieldKey ? { ...entry.perm, ...patch } : entry.perm
    )
  )
}

function updateSubformPermission(
  fieldKey: string,
  patch: Partial<ApprovalSubformPermission>
) {
  commitActiveNodePermissions(
    resolvedPermissionRows.value.map((entry) =>
      entry.field.key === fieldKey
        ? {
            ...entry.perm,
            subform: { ...entry.subform, ...patch },
          }
        : entry.perm
    )
  )
}

function applyBatchNodePermission(mode: FieldPermissionMode) {
  commitActiveNodePermissions(
    resolvedPermissionRows.value.map((entry) => ({
      ...entry.perm,
      mode,
      ...(mode !== 'editable' ? { required: false } : {}),
    }))
  )
}

/* ==================== 审批矩阵 ==================== */

const approvalMatrix = computed<ApprovalMatrixRow[]>(
  () => extensions.value.approvalMatrix
)

const propsUserMap = computed(
  () => new Map(props.users.map((user) => [user.id, user]))
)

const matrixRoleOptions = computed(() => {
  const set = new Set<string>(DEFAULT_APPROVAL_MATRIX_ROLES)
  for (const row of approvalMatrix.value) {
    if (row.role) set.add(row.role)
  }
  return Array.from(set).map((role) => ({ label: role, value: role }))
})

function addMatrixRow() {
  const next: ApprovalMatrixRow = {
    id: `matrix-${Date.now().toString(36)}`,
    department: '*',
    role: DEFAULT_APPROVAL_MATRIX_ROLES[0],
    approvers: [],
  }
  patchExtensions({ approvalMatrix: [...approvalMatrix.value, next] })
}

function updateMatrixRow(index: number, patch: Partial<ApprovalMatrixRow>) {
  patchExtensions({
    approvalMatrix: approvalMatrix.value.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    ),
  })
}

function updateMatrixApprovers(index: number, userIds: string[]) {
  const existingMap = new Map(
    (approvalMatrix.value[index]?.approvers ?? []).map((u) => [u.id, u])
  )
  const nextApprovers = userIds
    .map((id) => propsUserMap.value.get(id) ?? existingMap.get(id))
    .filter((u): u is ApprovalUserRef => Boolean(u))
  updateMatrixRow(index, { approvers: nextApprovers })
}

function removeMatrixRow(index: number) {
  patchExtensions({
    approvalMatrix: approvalMatrix.value.filter((_, idx) => idx !== index),
  })
}

const channelOptions = [
  { label: '站内信', value: '站内信' },
  { label: '邮件', value: '邮件' },
  { label: '短信', value: '短信' },
  { label: '钉钉工作通知', value: '钉钉工作通知' },
]

const notificationEvents = [
  { key: 'onSubmit', label: '提交成功' },
  { key: 'onPending', label: '待审批' },
  { key: 'onApproved', label: '审批通过' },
  { key: 'onRejected', label: '审批驳回' },
  { key: 'onCc', label: '抄送通知' },
  { key: 'onTimeout', label: '超时提醒' },
] as const

const timeoutEscalationOptions = [
  { label: '不升级', value: 'none' },
  { label: '升级到流程管理员', value: 'admin' },
  { label: '升级到上级主管', value: 'superior' },
]

const emptyApproverOptions = [
  { label: '自动通过', value: 'autoPass' },
  { label: '转交管理员', value: 'admin' },
  { label: '报错拦截', value: 'error' },
]

const duplicateApproverOptions = [
  { label: '自动去重', value: 'dedupe' },
  { label: '保留重复', value: 'keep' },
]

const nodeFailureOptions = [
  { label: '暂停流程', value: 'pause' },
  { label: '终止流程', value: 'terminate' },
  { label: '自动重试', value: 'retry' },
]

const initiationOptions = [
  { key: 'allowRevoke', label: '允许撤回' },
  { key: 'allowResubmit', label: '允许重新提交' },
  { key: 'allowUrge', label: '允许催办' },
  { key: 'allowTerminate', label: '允许终止流程' },
] as const

const dataScopeOptions = [
  { label: '仅本人发起', value: 'self' },
  { label: '本部门', value: 'department' },
  { label: '全部数据', value: 'all' },
]

const automationTriggerOptions = [
  { label: '流程开始', value: 'start' },
  { label: '节点完成', value: 'nodeComplete' },
  { label: '流程结束', value: 'end' },
]

const automationTypeOptions = [
  { label: 'Webhook', value: 'webhook' },
  { label: '更新状态', value: 'status' },
]

const userOptions = computed(() => {
  const seen = new Map<string, ApprovalUserRef>()
  for (const user of props.users) seen.set(user.id, user)
  for (const row of approvalMatrix.value) {
    for (const approver of row.approvers) {
      if (!seen.has(approver.id)) seen.set(approver.id, approver)
    }
  }
  return Array.from(seen.values()).map((user) => ({
    label: user.dept ? `${user.name} / ${user.dept}` : user.name,
    value: user.id,
  }))
})

function patchExtensions(patch: Partial<ApprovalWorkflowExtensions>) {
  emits('update:schema', {
    ...props.schema,
    extensions: {
      ...extensions.value,
      ...patch,
    },
  })
}

function patchNotifications(
  patch: Partial<ApprovalWorkflowExtensions['notifications']>
) {
  patchExtensions({
    notifications: { ...extensions.value.notifications, ...patch },
  })
}

function patchTimeout(patch: Partial<ApprovalGlobalTimeoutSettings>) {
  patchExtensions({ timeout: { ...extensions.value.timeout, ...patch } })
}

function patchException(patch: Partial<ApprovalExceptionPolicy>) {
  patchExtensions({
    exception: { ...extensions.value.exception, ...patch },
  })
}

function patchInitiation(
  patch: Partial<ApprovalWorkflowExtensions['initiation']>
) {
  patchExtensions({
    initiation: { ...extensions.value.initiation, ...patch },
  })
}

function patchDataPermission(patch: Partial<ApprovalDataPermission>) {
  patchExtensions({
    dataPermission: { ...extensions.value.dataPermission, ...patch },
  })
}

function addAutomation() {
  const action: ApprovalAutomationAction = {
    id: `automation-${Date.now().toString(36)}`,
    name: '新自动化动作',
    trigger: 'end',
    type: 'webhook',
    target: '',
    enabled: true,
  }
  patchExtensions({ automation: [...extensions.value.automation, action] })
}

function updateAutomation(
  index: number,
  patch: Partial<ApprovalAutomationAction>
) {
  patchExtensions({
    automation: extensions.value.automation.map((item, current) =>
      current === index ? { ...item, ...patch } : item
    ),
  })
}

function removeAutomation(index: number) {
  patchExtensions({
    automation: extensions.value.automation.filter(
      (_, current) => current !== index
    ),
  })
}
</script>
