<template>
  <div class="mt-12 rounded-7 bg-fill p-10">
    <div class="mb-8 flex items-center justify-between gap-8">
      <strong class="text-12px text-primary">
        条件分支（支持 AND / OR 条件组）
      </strong>
      <a-button size="small" type="primary" @click="emits('addBranch')">
        新增分支
      </a-button>
    </div>

    <div
      v-for="branch in branches"
      :key="branch.id"
      class="mb-10 rounded-6 b-1-secondary bg-container p-10"
    >
      <div class="flex items-center gap-6">
        <a-input
          size="small"
          class="flex-1"
          placeholder="分支名称"
          :value="branch.title"
          @update:value="
            (value: string) =>
              emits('updateBranch', branch.id, { title: String(value) })
          "
        />
        <span class="shrink-0 rounded-4 bg-fill px-6 py-2 text-10px text-muted">
          P{{ branch.priority }}
        </span>
      </div>

      <div class="mt-8 grid gap-8">
        <template
          v-for="(group, groupIdx) in branch.conditionGroups"
          :key="group.id"
        >
          <div
            v-if="groupIdx > 0"
            class="flex items-center gap-6 text-10px text-warning font-600"
          >
            <span class="h-1px flex-1 bg-border" />
            <span>或 (OR)</span>
            <span class="h-1px flex-1 bg-border" />
          </div>

          <div class="rounded-6 b-1-secondary/70 bg-fill/75 p-8 grid gap-6">
            <div class="flex items-center justify-between gap-6">
              <div class="flex items-center gap-6">
                <span class="text-11px text-secondary font-600">
                  条件组 {{ groupIdx + 1 }}
                </span>
                <a-select
                  size="small"
                  class="w-102"
                  :options="logicOptions"
                  :value="group.logic"
                  @change="
                    (v: unknown) =>
                      updateGroupLogic(
                        branch,
                        group.id,
                        v === 'or' ? 'or' : 'and'
                      )
                  "
                />
              </div>
              <a-button
                v-if="branch.conditionGroups.length > 1"
                danger
                size="small"
                type="text"
                @click="removeGroup(branch, group.id)"
              >
                <Icon name="i-lucide:x" :size="13" />
              </a-button>
            </div>

            <div
              v-for="rule in group.rules"
              :key="rule.id"
              class="rounded-6 bg-container p-7 grid gap-6"
            >
              <div class="grid grid-cols-2 gap-6">
                <a-select
                  size="small"
                  :options="fieldOptions"
                  :value="rule.field"
                  @change="
                    (v: unknown) =>
                      updateRuleField(branch, group.id, rule.id, String(v))
                  "
                />
                <a-select
                  size="small"
                  :options="operatorOptions"
                  :value="rule.operator"
                  @change="
                    (v: unknown) =>
                      updateRule(branch, group.id, rule.id, {
                        operator: v as ConditionOperator,
                      })
                  "
                />
              </div>

              <div class="flex items-center gap-6">
                <a-input
                  v-if="
                    rule.operator !== 'empty' && rule.operator !== 'notEmpty'
                  "
                  size="small"
                  :value="rule.value"
                  :placeholder="
                    rule.operator === 'in' || rule.operator === 'notIn'
                      ? '多个值用逗号分隔'
                      : '条件值'
                  "
                  @update:value="
                    (v: string) =>
                      updateRule(branch, group.id, rule.id, {
                        value: String(v),
                      })
                  "
                />
                <span v-else class="flex-1 text-11px text-muted">
                  无需输入目标值
                </span>
                <a-input
                  v-if="rule.operator === 'between'"
                  size="small"
                  :value="rule.secondValue"
                  placeholder="结束值"
                  @update:value="
                    (v: string) =>
                      updateRule(branch, group.id, rule.id, {
                        secondValue: String(v),
                      })
                  "
                />
                <a-button
                  danger
                  size="small"
                  type="text"
                  @click="removeRule(branch, group.id, rule.id)"
                >
                  <Icon name="i-lucide:trash-2" :size="13" />
                </a-button>
              </div>
            </div>

            <a-button
              block
              size="small"
              type="dashed"
              @click="addRule(branch, group.id)"
            >
              + 组内条件
            </a-button>
          </div>
        </template>
      </div>

      <div class="mt-8 flex items-center gap-6">
        <a-button block size="small" type="dashed" @click="addGroup(branch)">
          + 新增 OR 条件组
        </a-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { SYSTEM_CONDITION_FIELDS } from '../data'
import { createId } from '../utils/node-tree'
import type {
  ApprovalBranch,
  ApprovalConditionGroup,
  ApprovalConditionRule,
  ApprovalFormField,
  ConditionOperator,
} from '../types'

const props = withDefaults(
  defineProps<{
    branches: readonly ApprovalBranch[]
    formFields?: readonly ApprovalFormField[]
  }>(),
  { formFields: () => [] }
)

const emits = defineEmits<{
  addBranch: []
  updateBranch: [branchId: string, patch: Partial<ApprovalBranch>]
}>()

const logicOptions = [
  { label: '且 (AND)', value: 'and' },
  { label: '或 (OR)', value: 'or' },
]

const operatorOptions: { label: string; value: ConditionOperator }[] = [
  { label: '等于', value: 'eq' },
  { label: '不等于', value: 'neq' },
  { label: '大于', value: 'gt' },
  { label: '大于等于', value: 'gte' },
  { label: '小于', value: 'lt' },
  { label: '小于等于', value: 'lte' },
  { label: '包含', value: 'contains' },
  { label: '介于', value: 'between' },
  { label: '属于列表', value: 'in' },
  { label: '不属于', value: 'notIn' },
  { label: '为空', value: 'empty' },
  { label: '非空', value: 'notEmpty' },
]

const fieldOptions = computed(() => {
  const systemOpts = SYSTEM_CONDITION_FIELDS.map((item) => ({
    label: item.label,
    value: item.key,
  }))
  const formOpts = props.formFields
    .filter((f) => f.type !== 'divider' && f.type !== 'alert')
    .map((f) => ({
      label: f.label,
      value: f.key,
    }))
  return [...formOpts, ...systemOpts]
})

const fieldLabelMap = computed(
  () => new Map(fieldOptions.value.map((item) => [item.value, item.label]))
)

function commitGroups(
  branch: ApprovalBranch,
  groups: ApprovalConditionGroup[]
) {
  emits('updateBranch', branch.id, {
    conditionGroups: groups.filter((g) => g.rules.length > 0),
  })
}

function createDefaultRule(): ApprovalConditionRule {
  const first = fieldOptions.value[0]
  return {
    id: createId('rule'),
    field: first?.value ?? 'amount',
    label: first?.label ?? '金额',
    operator: 'gte',
    value: '',
  }
}

function addGroup(branch: ApprovalBranch) {
  const nextGroup: ApprovalConditionGroup = {
    id: createId('group'),
    logic: 'and',
    rules: [createDefaultRule()],
  }
  commitGroups(branch, [...branch.conditionGroups, nextGroup])
}

function removeGroup(branch: ApprovalBranch, groupId: string) {
  commitGroups(
    branch,
    branch.conditionGroups.filter((g) => g.id !== groupId)
  )
}

function updateGroupLogic(
  branch: ApprovalBranch,
  groupId: string,
  logic: 'and' | 'or'
) {
  commitGroups(
    branch,
    branch.conditionGroups.map((g) => (g.id === groupId ? { ...g, logic } : g))
  )
}

function addRule(branch: ApprovalBranch, groupId: string) {
  commitGroups(
    branch,
    branch.conditionGroups.map((g) =>
      g.id === groupId ? { ...g, rules: [...g.rules, createDefaultRule()] } : g
    )
  )
}

function updateRule(
  branch: ApprovalBranch,
  groupId: string,
  ruleId: string,
  patch: Partial<ApprovalConditionRule>
) {
  commitGroups(
    branch,
    branch.conditionGroups.map((g) =>
      g.id === groupId
        ? {
            ...g,
            rules: g.rules.map((r) =>
              r.id === ruleId ? { ...r, ...patch } : r
            ),
          }
        : g
    )
  )
}

function updateRuleField(
  branch: ApprovalBranch,
  groupId: string,
  ruleId: string,
  fieldKey: string
) {
  updateRule(branch, groupId, ruleId, {
    field: fieldKey,
    label: fieldLabelMap.value.get(fieldKey) ?? fieldKey,
  })
}

function removeRule(branch: ApprovalBranch, groupId: string, ruleId: string) {
  commitGroups(
    branch,
    branch.conditionGroups.map((g) =>
      g.id === groupId
        ? { ...g, rules: g.rules.filter((r) => r.id !== ruleId) }
        : g
    )
  )
}
</script>
