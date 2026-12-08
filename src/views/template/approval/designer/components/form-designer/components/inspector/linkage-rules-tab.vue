<template>
  <div class="flex flex-col gap-12 pt-8">
    <div class="flex items-center justify-center">
      <a-button type="primary" ghost @click="emits('add-rule', selectedNodeId)">
        + 新增规则
      </a-button>
    </div>

    <div
      v-if="rules.length > 0 && selectedNodeId"
      class="flex items-center gap-6"
    >
      <a-segmented
        v-model:value="filterMode"
        size="small"
        block
        :options="filterOptions"
      />
    </div>

    <a-empty
      v-if="visibleRules.length === 0"
      :description="
        rules.length === 0 ? '暂无联动规则' : '当前选中组件暂无关联规则'
      "
      class="my-16"
    />

    <div
      v-for="rule in visibleRules"
      :key="rule.id"
      class="flex flex-col gap-10 rounded-8 b-1-secondary bg-fill/55 p-10"
      :class="{ 'border-primary/40': isRuleRelated(rule) }"
    >
      <div class="flex items-center gap-6">
        <a-input
          class="flex-1"
          :value="rule.name"
          @update:value="
            (v: string) =>
              emits(
                'update-rule',
                rule.id,
                (r) => ({ ...r, name: String(v) }),
                'name'
              )
          "
        />
        <span
          v-if="isRuleRelated(rule)"
          class="shrink-0 rounded-4 bg-primary/10 px-5 py-2 text-10px text-primary font-500"
        >
          关联当前
        </span>
        <a-switch
          :checked="rule.enabled"
          @update:checked="
            (c: boolean) =>
              emits('update-rule', rule.id, (r) => ({ ...r, enabled: c }))
          "
        />
        <button
          type="button"
          class="toolbar-icon-button-sm hover:text-error!"
          title="删除规则"
          @click="emits('remove-rule', rule.id)"
        >
          <Icon name="i-lucide:trash-2" :size="14" />
        </button>
      </div>

      <!-- 条件列表 -->
      <div class="flex flex-col gap-6">
        <div
          class="flex items-center justify-between gap-6 text-13px text-secondary"
        >
          <div class="flex items-center gap-6">
            <span>当满足</span>
            <a-select
              class="w-116"
              :options="logicOptions"
              :value="rule.when.logic"
              @change="
                (v: unknown) =>
                  emits('update-rule', rule.id, (r) => ({
                    ...r,
                    when: { ...r.when, logic: v === 'or' ? 'or' : 'and' },
                  }))
              "
            />
          </div>
          <a-button type="link" class="px-4!" @click="addRuleCondition(rule)">
            + 条件
          </a-button>
        </div>

        <div
          v-for="(cond, cIdx) in rule.when.conditions"
          :key="cIdx"
          class="flex flex-col gap-6 rounded-6 bg-container p-8 b-1-muted"
        >
          <div class="flex items-center gap-4">
            <a-select
              class="min-w-0 flex-1"
              placeholder="选择监听字段"
              :options="dataFieldOptions"
              :value="cond.field || undefined"
              @change="
                (v: unknown) =>
                  updateRuleCondition(rule, cIdx, { field: String(v) })
              "
            />
            <button
              type="button"
              class="toolbar-icon-button-sm hover:text-error!"
              :disabled="rule.when.conditions.length <= 1"
              title="删除条件"
              @click="removeRuleCondition(rule, cIdx)"
            >
              <Icon name="i-lucide:x" :size="13" />
            </button>
          </div>
          <div
            class="grid gap-6"
            :class="
              cond.operator !== 'empty' && cond.operator !== 'notEmpty'
                ? 'grid-cols-[116px_minmax(0,1fr)]'
                : 'grid-cols-1'
            "
          >
            <a-select
              class="min-w-0"
              :options="operatorOptions"
              :value="cond.operator"
              @change="
                (v: unknown) =>
                  updateRuleCondition(rule, cIdx, {
                    operator: v as FormLinkageOperator,
                  })
              "
            />
            <template
              v-if="cond.operator !== 'empty' && cond.operator !== 'notEmpty'"
            >
              <!-- 随监听字段类型动态切换对比值输入控件 -->
              <a-select
                v-if="getConditionValueKind(cond.field) === 'switch'"
                class="min-w-0"
                :options="switchValueOptions"
                :value="cond.value || undefined"
                placeholder="选择状态"
                @change="
                  (v: unknown) =>
                    updateRuleCondition(rule, cIdx, { value: String(v ?? '') })
                "
              />
              <a-select
                v-else-if="getConditionValueKind(cond.field) === 'options'"
                class="min-w-0"
                allow-clear
                :options="getConditionSelectOptions(cond.field)"
                :value="cond.value || undefined"
                placeholder="选择对比选项"
                @change="
                  (v: unknown) =>
                    updateRuleCondition(rule, cIdx, {
                      value: v === undefined ? '' : String(v),
                    })
                "
              />
              <a-input-number
                v-else-if="getConditionValueKind(cond.field) === 'number'"
                class="w-full"
                :value="parseNumericValue(cond.value)"
                placeholder="输入对比数值"
                @update:value="
                  (v: number | null) =>
                    updateRuleCondition(rule, cIdx, {
                      value: v === null || v === undefined ? '' : String(v),
                    })
                "
              />
              <a-input
                v-else
                :value="cond.value ?? ''"
                placeholder="对比值"
                @update:value="
                  (v: string) =>
                    updateRuleCondition(rule, cIdx, { value: String(v) })
                "
              />
            </template>
          </div>
        </div>
      </div>

      <!-- 执行动作 -->
      <div class="flex flex-col gap-6">
        <div class="flex items-center justify-between text-13px text-secondary">
          <span>则执行动作</span>
          <a-button type="link" class="px-4!" @click="addRuleAction(rule)">
            + 动作
          </a-button>
        </div>
        <div
          v-for="(act, aIdx) in rule.actions"
          :key="aIdx"
          class="grid grid-cols-[108px_minmax(0,1fr)_auto] items-center gap-6"
        >
          <a-select
            class="min-w-0"
            :options="effectOptions"
            :value="act.effect"
            @change="
              (v: unknown) =>
                updateRuleAction(rule, aIdx, {
                  effect: v as FormLinkageEffect,
                })
            "
          />
          <a-select
            class="min-w-0"
            placeholder="目标组件"
            :options="allNodeOptions"
            :value="act.targetId"
            @change="
              (v: unknown) =>
                updateRuleAction(rule, aIdx, { targetId: String(v) })
            "
          />
          <button
            type="button"
            class="toolbar-icon-button-sm hover:text-error!"
            :disabled="rule.actions.length <= 1"
            @click="removeRuleAction(rule, aIdx)"
          >
            <Icon name="i-lucide:x" :size="13" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components/icon'
import type {
  FormLinkageAction,
  FormLinkageCondition,
  FormLinkageEffect,
  FormLinkageOperator,
  FormLinkageRule,
  FormNodeSchema,
} from '@/components/approval-designer'
import { normalizeOptions } from '../../schema'

const props = defineProps<{
  /**
   * @desc 当前选中的节点 ID（可选，全局联动管理时为空）
   */
  selectedNodeId?: string
  /**
   * @desc 当前选中节点的字段名（用于匹配关联条件）
   */
  selectedNodeName?: string
  /**
   * @desc 全量节点列表（作为联动动作目标选项）
   */
  allNodes: readonly FormNodeSchema[]
  /**
   * @desc 顶层数据字段列表（作为条件监听字段选项）
   */
  dataNodes: readonly FormNodeSchema[]
  /**
   * @desc 联动规则列表
   */
  rules: readonly FormLinkageRule[]
}>()

const emits = defineEmits<{
  'add-rule': [targetId?: string]
  'update-rule': [
    ruleId: string,
    updater: (rule: FormLinkageRule) => FormLinkageRule,
    coalesceKey?: string,
  ]
  'remove-rule': [ruleId: string]
}>()

const logicOptions = [
  { label: '全部条件', value: 'and' },
  { label: '任意条件', value: 'or' },
]

const operatorOptions: { label: string; value: FormLinkageOperator }[] = [
  { label: '等于', value: 'eq' },
  { label: '不等于', value: 'neq' },
  { label: '大于', value: 'gt' },
  { label: '大于等于', value: 'gte' },
  { label: '小于', value: 'lt' },
  { label: '小于等于', value: 'lte' },
  { label: '包含', value: 'contains' },
  { label: '为空', value: 'empty' },
  { label: '非空', value: 'notEmpty' },
]

const effectOptions: { label: string; value: FormLinkageEffect }[] = [
  { label: '显示', value: 'show' },
  { label: '隐藏', value: 'hide' },
  { label: '设为必填', value: 'require' },
  { label: '取消必填', value: 'optional' },
  { label: '设为只读', value: 'readonly' },
  { label: '取消只读', value: 'editable' },
  { label: '禁用', value: 'disable' },
  { label: '启用', value: 'enable' },
]

const switchValueOptions = [
  { label: '开启 (是)', value: 'true' },
  { label: '关闭 (否)', value: 'false' },
]

const demoUserOptions = [
  { label: '张敏 / 销售一部', value: '张敏' },
  { label: '李航 / 财务部', value: '李航' },
  { label: '王珂 / 行政部', value: '王珂' },
  { label: '赵宁 / 总经办', value: '赵宁' },
]

const demoDepartmentOptions = [
  { label: '研发中心', value: '研发中心' },
  { label: '产品设计部', value: '产品设计部' },
  { label: '财务部', value: '财务部' },
  { label: '行政人事部', value: '行政人事部' },
  { label: '市场营销部', value: '市场营销部' },
]

const filterMode = shallowRef<'all' | 'related'>('all')

const dataNodeByName = computed(() => {
  const map = new Map<string, FormNodeSchema>()
  for (const node of props.dataNodes) {
    if (node.name) map.set(node.name, node)
  }
  return map
})

function getConditionValueKind(
  fieldName: string
): 'switch' | 'options' | 'number' | 'text' {
  const node = dataNodeByName.value.get(fieldName)
  if (!node) return 'text'
  if (node.type === 'switch') return 'switch'
  if (
    ['select', 'radio', 'checkbox', 'user', 'department'].includes(node.type)
  ) {
    return 'options'
  }
  if (['number', 'money', 'slider', 'rate'].includes(node.type)) {
    return 'number'
  }
  return 'text'
}

function getConditionSelectOptions(fieldName: string) {
  const node = dataNodeByName.value.get(fieldName)
  if (!node) return []
  if (node.type === 'user') return demoUserOptions
  if (node.type === 'department') return demoDepartmentOptions
  return normalizeOptions(node.componentProps.options)
}

function parseNumericValue(value?: string): number | undefined {
  if (value === undefined || value === '') return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

function isRuleRelated(rule: FormLinkageRule): boolean {
  if (!props.selectedNodeId) return false
  if (rule.actions.some((act) => act.targetId === props.selectedNodeId)) {
    return true
  }
  return (
    Boolean(props.selectedNodeName) &&
    rule.when.conditions.some((cond) => cond.field === props.selectedNodeName)
  )
}

const relatedRules = computed(() =>
  props.rules.filter((rule) => isRuleRelated(rule))
)

const visibleRules = computed(() =>
  props.selectedNodeId && filterMode.value === 'related'
    ? relatedRules.value
    : props.rules
)

const filterOptions = computed(() => [
  { label: `全部 (${props.rules.length})`, value: 'all' },
  { label: `关联当前 (${relatedRules.value.length})`, value: 'related' },
])

const dataFieldOptions = computed(() =>
  props.dataNodes
    .filter((n) => Boolean(n.name))
    .map((n) => ({
      label: `${n.label} (${n.name})`,
      value: n.name!,
    }))
)

const allNodeOptions = computed(() =>
  props.allNodes.map((n) => ({
    label: n.name ? `${n.label} (${n.name})` : n.label,
    value: n.id,
  }))
)

function addRuleCondition(rule: FormLinkageRule) {
  const defaultField = dataFieldOptions.value[0]?.value ?? ''
  emits('update-rule', rule.id, (current) => ({
    ...current,
    when: {
      ...current.when,
      conditions: [
        ...current.when.conditions,
        { field: defaultField, operator: 'eq', value: '' },
      ],
    },
  }))
}

function updateRuleCondition(
  rule: FormLinkageRule,
  index: number,
  patch: Partial<FormLinkageCondition>
) {
  emits('update-rule', rule.id, (current) => ({
    ...current,
    when: {
      ...current.when,
      conditions: current.when.conditions.map((cond, idx) =>
        idx === index ? { ...cond, ...patch } : cond
      ),
    },
  }))
}

function removeRuleCondition(rule: FormLinkageRule, index: number) {
  if (rule.when.conditions.length <= 1) return
  emits('update-rule', rule.id, (current) => ({
    ...current,
    when: {
      ...current.when,
      conditions: current.when.conditions.filter((_, idx) => idx !== index),
    },
  }))
}

function addRuleAction(rule: FormLinkageRule) {
  const target = props.selectedNodeId || props.allNodes[0]?.id
  if (!target) return
  emits('update-rule', rule.id, (current) => ({
    ...current,
    actions: [...current.actions, { targetId: target, effect: 'show' }],
  }))
}

function updateRuleAction(
  rule: FormLinkageRule,
  index: number,
  patch: Partial<FormLinkageAction>
) {
  emits('update-rule', rule.id, (current) => ({
    ...current,
    actions: current.actions.map((act, idx) =>
      idx === index ? { ...act, ...patch } : act
    ),
  }))
}

function removeRuleAction(rule: FormLinkageRule, index: number) {
  emits('update-rule', rule.id, (current) => ({
    ...current,
    actions: current.actions.filter((_, idx) => idx !== index),
  }))
}
</script>
