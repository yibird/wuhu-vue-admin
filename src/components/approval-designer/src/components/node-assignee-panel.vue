<template>
  <div class="grid gap-10">
    <!-- 统一选人规则列表（多条规则取并集生效） -->
    <div class="rounded-7 bg-fill p-10">
      <div class="flex items-center justify-between gap-6">
        <strong class="text-12px text-primary">
          处理人规则{{
            assignee.rules.length > 1
              ? `（共 ${assignee.rules.length} 条取并集）`
              : ''
          }}
        </strong>
        <a-button size="small" type="link" class="px-4!" @click="addRule">
          + 叠加规则
        </a-button>
      </div>

      <div class="mt-8 grid gap-8">
        <div
          v-for="(rule, idx) in assignee.rules"
          :key="rule.id"
          class="rounded-6 b-1-secondary bg-container p-8 grid gap-7"
        >
          <div class="flex items-center gap-6">
            <span
              v-if="assignee.rules.length > 1"
              class="shrink-0 rounded-4 bg-fill px-5 py-1 text-10px text-secondary font-600"
            >
              规则 {{ idx + 1 }}
            </span>
            <a-select
              size="small"
              class="flex-1"
              :value="rule.mode"
              :options="assigneeModes"
              @change="
                (v: unknown) =>
                  updateRule(idx, { mode: v as ApprovalAssigneeMode })
              "
            />
            <a-button
              v-if="assignee.rules.length > 1"
              danger
              size="small"
              type="text"
              @click="removeRule(idx)"
            >
              <Icon name="i-lucide:trash-2" :size="13" />
            </a-button>
          </div>

          <a-select
            v-if="rule.mode === 'user'"
            size="small"
            class="w-full"
            mode="multiple"
            :max-tag-count="2"
            placeholder="请选择指定审批成员"
            :options="userOptions"
            :value="rule.users.map((u) => u.id)"
            @change="
              (ids: unknown) =>
                updateRule(idx, { users: resolveUsers(ids as string[]) })
            "
          />

          <a-select
            v-else-if="rule.mode === 'role'"
            size="small"
            class="w-full"
            mode="tags"
            placeholder="选择或输入角色名"
            :options="roleOptions"
            :value="rule.roles"
            @change="
              (roles: unknown) => updateRule(idx, { roles: roles as string[] })
            "
          />

          <a-select
            v-else-if="rule.mode === 'formUser'"
            size="small"
            class="w-full"
            placeholder="选择表单中的人员控件字段"
            :options="userFieldOptions"
            :value="rule.formField || undefined"
            @change="
              (v: unknown) => updateRule(idx, { formField: String(v ?? '') })
            "
          />

          <div
            v-else-if="rule.mode === 'matrix'"
            class="grid grid-cols-2 gap-6"
          >
            <label class="block text-11px text-secondary">
              矩阵角色
              <a-select
                size="small"
                class="mt-4 w-full"
                :options="matrixRoleOptions"
                :value="rule.matrixRole"
                @change="
                  (v: unknown) => updateRule(idx, { matrixRole: String(v) })
                "
              />
            </label>
            <label class="block text-11px text-secondary">
              部门维度来源
              <a-select
                size="small"
                class="mt-4 w-full"
                :options="deptSourceOptions"
                :value="rule.matrixDeptField"
                @change="
                  (v: unknown) =>
                    updateRule(idx, { matrixDeptField: String(v) })
                "
              />
            </label>
          </div>

          <a-space-compact
            v-else-if="
              rule.mode === 'supervisor' || rule.mode === 'continuousSupervisor'
            "
            block
          >
            <a-space-addon>主管层级</a-space-addon>
            <a-input-number
              size="small"
              class="w-full"
              :min="1"
              :max="10"
              :value="rule.supervisorLevel"
              @update:value="
                (v: number | null) =>
                  updateRule(idx, { supervisorLevel: Math.max(1, v ?? 1) })
              "
            />
          </a-space-compact>
        </div>
      </div>
    </div>

    <!-- 多人审批方式与去重/跳过策略 -->
    <div class="rounded-7 bg-fill p-10 grid gap-8">
      <strong class="text-12px text-primary">会签与人员去重</strong>

      <div
        class="grid gap-8"
        :class="
          assignee.multiMode === 'percent' ? 'grid-cols-2' : 'grid-cols-1'
        "
      >
        <label class="block text-12px text-secondary">
          多人审批方式
          <a-select
            size="small"
            class="mt-5 w-full"
            :value="assignee.multiMode"
            :options="multiModes"
            @change="
              (v: unknown) =>
                patchAssignee({ multiMode: v as ApprovalMultiMode })
            "
          />
        </label>

        <label
          v-if="assignee.multiMode === 'percent'"
          class="block text-12px text-secondary"
        >
          通过比例 (%)
          <a-input-number
            size="small"
            class="mt-5 w-full"
            :min="1"
            :max="100"
            :value="assignee.percent"
            @update:value="
              (v: number | null) =>
                patchAssignee({ percent: Math.min(100, Math.max(1, v ?? 60)) })
            "
          />
        </label>
      </div>

      <label class="block text-12px text-secondary">
        空审批人兜底策略
        <a-select
          size="small"
          class="mt-5 w-full"
          :options="emptyStrategyOptions"
          :value="assignee.emptyStrategy"
          @change="
            (v: unknown) =>
              patchAssignee({ emptyStrategy: v as EmptyApproverStrategy })
          "
        />
      </label>

      <div class="grid gap-6 b-t-1-secondary/60 pt-6">
        <div class="flex items-center justify-between gap-8">
          <span class="text-12px text-secondary">重复审批人自动去重</span>
          <a-switch
            size="small"
            :checked="assignee.deduplicate"
            @update:checked="(c: boolean) => patchAssignee({ deduplicate: c })"
          />
        </div>
        <div class="flex items-center justify-between gap-8">
          <span class="text-12px text-secondary"
            >相邻节点同一审批人自动跳过</span
          >
          <a-switch
            size="small"
            :checked="assignee.skipAdjacentSameApprover"
            @update:checked="
              (c: boolean) => patchAssignee({ skipAdjacentSameApprover: c })
            "
          />
        </div>
        <div class="flex items-center justify-between gap-8">
          <span class="text-12px text-secondary">允许审批自己提交的单据</span>
          <a-switch
            size="small"
            :checked="assignee.allowSelfApproval"
            @update:checked="
              (c: boolean) => patchAssignee({ allowSelfApproval: c })
            "
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { createAssigneeRule, DEFAULT_APPROVAL_MATRIX_ROLES } from '../data'
import type {
  ApprovalAssigneeConfig,
  ApprovalAssigneeMode,
  ApprovalAssigneeRule,
  ApprovalFormField,
  ApprovalMatrixRow,
  ApprovalMultiMode,
  ApprovalUserRef,
  EmptyApproverStrategy,
} from '../types'

const props = withDefaults(
  defineProps<{
    assignee: ApprovalAssigneeConfig
    users: readonly ApprovalUserRef[]
    formFields?: readonly ApprovalFormField[]
    approvalMatrix?: readonly ApprovalMatrixRow[]
  }>(),
  {
    formFields: () => [],
    approvalMatrix: () => [],
  }
)

const emits = defineEmits<{
  update: [assignee: ApprovalAssigneeConfig]
}>()

const assigneeModes: { label: string; value: ApprovalAssigneeMode }[] = [
  { label: '指定成员', value: 'user' },
  { label: '审批矩阵（部门 × 角色）', value: 'matrix' },
  { label: '指定角色', value: 'role' },
  { label: '直属主管', value: 'supervisor' },
  { label: '部门主管', value: 'departmentSupervisor' },
  { label: '连续多级主管', value: 'continuousSupervisor' },
  { label: '发起人自选', value: 'initiatorSelect' },
  { label: '表单联系人', value: 'formUser' },
  { label: '发起人本人', value: 'initiator' },
]

const multiModes: { label: string; value: ApprovalMultiMode }[] = [
  { label: '依次审批', value: 'sequential' },
  { label: '会签（全部同意）', value: 'parallelAll' },
  { label: '或签（一人同意）', value: 'parallelAny' },
  { label: '按百分比通过', value: 'percent' },
]

const emptyStrategyOptions: { label: string; value: EmptyApproverStrategy }[] =
  [
    { label: '自动通过', value: 'autoPass' },
    { label: '转交管理员', value: 'admin' },
    { label: '报错拦截', value: 'error' },
  ]

const roleOptions = [
  '部门经理',
  '财务初审',
  '财务总监',
  '法务专员',
  '人事主管',
  '分管副总',
  '总经理',
].map((name) => ({ label: name, value: name }))

const userMap = computed(() => new Map(props.users.map((u) => [u.id, u])))

const userOptions = computed(() =>
  props.users.map((user) => ({
    label: user.dept ? `${user.name} / ${user.dept}` : user.name,
    value: user.id,
  }))
)

const userFieldOptions = computed(() => {
  const userFields = props.formFields.filter((f) => f.type === 'user')
  const source =
    userFields.length > 0
      ? userFields
      : props.formFields.filter(
          (f) => f.type !== 'divider' && f.type !== 'alert'
        )
  return source.map((f) => ({ label: `${f.label} (${f.key})`, value: f.key }))
})

const matrixRoleOptions = computed(() => {
  const roles = new Set<string>(DEFAULT_APPROVAL_MATRIX_ROLES)
  for (const row of props.approvalMatrix) {
    if (row.role) roles.add(row.role)
  }
  return Array.from(roles).map((role) => ({ label: role, value: role }))
})

const deptSourceOptions = computed(() => {
  const deptFields = props.formFields
    .filter((f) => f.type === 'department')
    .map((f) => ({ label: `表单字段：${f.label}`, value: f.key }))
  return [
    { label: '发起人所属部门（系统）', value: '__initiatorDept__' },
    ...deptFields,
  ]
})

function resolveUsers(ids: string[]): ApprovalUserRef[] {
  const map = userMap.value
  return ids
    .map((id) => map.get(id))
    .filter((u): u is ApprovalUserRef => Boolean(u))
}

function patchAssignee(patch: Partial<ApprovalAssigneeConfig>) {
  emits('update', {
    ...props.assignee,
    ...patch,
  })
}

function addRule() {
  patchAssignee({
    rules: [...props.assignee.rules, createAssigneeRule('matrix')],
  })
}

function updateRule(index: number, patch: Partial<ApprovalAssigneeRule>) {
  patchAssignee({
    rules: props.assignee.rules.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    ),
  })
}

function removeRule(index: number) {
  if (props.assignee.rules.length <= 1) return
  patchAssignee({
    rules: props.assignee.rules.filter((_, idx) => idx !== index),
  })
}
</script>
