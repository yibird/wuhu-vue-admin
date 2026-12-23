<template>
  <div class="mt-12 rounded-7 bg-fill p-10">
    <div class="flex items-center justify-between gap-6">
      <strong class="text-12px text-primary">节点前后附加动作</strong>
      <a-button size="small" type="link" class="px-4!" @click="addAction">
        + 添加动作
      </a-button>
    </div>

    <p
      v-if="actions.length === 0"
      class="m-0 mt-6 text-11px text-muted leading-16px"
    >
      可配置进入节点前或提交后自动执行的动作（如字段自动赋值、外部 Webhook
      回调）。
    </p>

    <div v-else class="mt-8 grid gap-8">
      <div
        v-for="(action, idx) in actions"
        :key="action.id"
        class="rounded-6 b-1-secondary bg-container p-8 grid gap-6"
      >
        <div class="flex items-center gap-6">
          <a-input
            size="small"
            class="flex-1"
            placeholder="动作名称"
            :value="action.name"
            @update:value="
              (v: string) => updateAction(idx, { name: String(v) })
            "
          />
          <a-switch
            size="small"
            :checked="action.enabled"
            @update:checked="(c: boolean) => updateAction(idx, { enabled: c })"
          />
          <a-button danger size="small" type="text" @click="removeAction(idx)">
            <Icon name="i-lucide:trash-2" :size="13" />
          </a-button>
        </div>

        <div class="grid grid-cols-2 gap-6">
          <a-select
            size="small"
            :options="timingOptions"
            :value="action.timing"
            @change="
              (v: unknown) =>
                updateAction(idx, { timing: v as ApprovalNodeActionTiming })
            "
          />
          <a-select
            size="small"
            :options="typeOptions"
            :value="action.type"
            @change="
              (v: unknown) =>
                updateAction(idx, { type: v as ApprovalNodeHookActionType })
            "
          />
        </div>

        <template v-if="action.type === 'setField'">
          <a-select
            size="small"
            placeholder="选择目标表单字段"
            :options="fieldOptions"
            :value="action.targetField"
            @change="
              (v: unknown) => updateAction(idx, { targetField: String(v) })
            "
          />
          <a-input
            size="small"
            placeholder="赋值内容（支持 ${currentUser} / ${currentDate} / ${nodeTitle}）"
            :value="action.valueExpr"
            @update:value="
              (v: string) => updateAction(idx, { valueExpr: String(v) })
            "
          />
          <div class="flex flex-wrap gap-4">
            <button
              v-for="token in exprPresets"
              :key="token.expr"
              type="button"
              class="cursor-pointer rounded-4 b-1-secondary bg-fill px-5 py-1 text-10px text-secondary hover:(border-primary/45 text-primary)"
              @click="
                updateAction(idx, {
                  valueExpr: `${action.valueExpr ?? ''}${token.expr}`,
                })
              "
            >
              + {{ token.label }}
            </button>
          </div>
        </template>

        <a-input
          v-else-if="action.type === 'webhook'"
          size="small"
          placeholder="https://api.example.com/approval/hook"
          :value="action.webhookUrl"
          @update:value="
            (v: string) => updateAction(idx, { webhookUrl: String(v) })
          "
        />

        <a-input
          v-else
          size="small"
          placeholder="自定义通知文案（如：单据已由 ${currentUser} 审核通过）"
          :value="action.notifyContent"
          @update:value="
            (v: string) => updateAction(idx, { notifyContent: String(v) })
          "
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { createId } from '../utils/node-tree'
import type {
  ApprovalFormField,
  ApprovalNodeActionTiming,
  ApprovalNodeHookAction,
  ApprovalNodeHookActionType,
} from '../types'

const props = withDefaults(
  defineProps<{
    actions: readonly ApprovalNodeHookAction[]
    formFields?: readonly ApprovalFormField[]
  }>(),
  {
    formFields: () => [],
  }
)

const emits = defineEmits<{
  update: [actions: ApprovalNodeHookAction[]]
}>()

const timingOptions: { label: string; value: ApprovalNodeActionTiming }[] = [
  { label: '节点提交后', value: 'afterSubmit' },
  { label: '进入节点前', value: 'beforeEnter' },
]

const typeOptions: { label: string; value: ApprovalNodeHookActionType }[] = [
  { label: '字段自动赋值', value: 'setField' },
  { label: 'Webhook 回调', value: 'webhook' },
  { label: '发送自定义通知', value: 'notify' },
]

const exprPresets = [
  { label: '当前审批人', expr: '${currentUser}' },
  { label: '当前日期', expr: '${currentDate}' },
  { label: '当前节点', expr: '${nodeTitle}' },
]

const fieldOptions = computed(() =>
  props.formFields
    .filter((f) => f.type !== 'divider' && f.type !== 'alert')
    .map((f) => ({ label: `${f.label} (${f.key})`, value: f.key }))
)

function addAction() {
  const firstField = fieldOptions.value[0]?.value
  const next: ApprovalNodeHookAction = {
    id: createId('hook'),
    name: `附加动作 ${props.actions.length + 1}`,
    timing: 'afterSubmit',
    type: 'setField',
    enabled: true,
    targetField: firstField,
    valueExpr: '${currentUser}',
  }
  emits('update', [...props.actions, next])
}

function updateAction(index: number, patch: Partial<ApprovalNodeHookAction>) {
  emits(
    'update',
    props.actions.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    )
  )
}

function removeAction(index: number) {
  emits(
    'update',
    props.actions.filter((_, idx) => idx !== index)
  )
}
</script>
