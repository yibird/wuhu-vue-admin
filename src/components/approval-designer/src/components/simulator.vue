<template>
  <section
    class="min-h-0 min-w-0 grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-8 b-1-secondary bg-container shadow-xs"
    :data-testid="APPROVAL_WORKFLOW_SELECTORS.simulator"
  >
    <header class="border-b border-regular px-12 py-10">
      <h2 class="m-0 text-14px font-800 text-primary">路径仿真与校验</h2>
      <p class="m-0 mt-3 text-12px text-secondary">
        填写模拟发起人与真实表单字段值，实时高亮流程图命中分支、审批矩阵解析结果与附加动作
      </p>
    </header>

    <div class="min-h-0 p-12 w-full h-full overflow-x-hidden overflow-y-auto">
      <!-- 发起人上下文 -->
      <div class="mb-10 grid gap-8 rounded-7 b-1-secondary/70 bg-fill/45 p-10">
        <strong class="text-12px text-main">模拟发起人环境</strong>
        <div class="grid grid-cols-3 gap-8">
          <label class="block text-11px text-secondary">
            发起人
            <a-input
              size="small"
              class="mt-4"
              :value="input.applicant"
              @update:value="
                (v: string) => patchInput({ applicant: String(v) })
              "
            />
          </label>
          <label class="block text-11px text-secondary">
            发起人部门
            <a-input
              size="small"
              class="mt-4"
              :value="input.department"
              @update:value="
                (v: string) => patchInput({ department: String(v) })
              "
            />
          </label>
          <label class="block text-11px text-secondary">
            发起人角色
            <a-input
              size="small"
              class="mt-4"
              placeholder="如 普通员工 / 部门经理"
              :value="input.initiatorRole"
              @update:value="
                (v: string) => patchInput({ initiatorRole: String(v) })
              "
            />
          </label>
        </div>

        <!-- 动态表单字段值 -->
        <template v-if="dynamicFields.length > 0">
          <strong class="mt-4 text-12px text-main">模拟表单字段值</strong>
          <div class="grid grid-cols-2 gap-8">
            <label
              v-for="field in dynamicFields"
              :key="field.key"
              class="block text-11px text-secondary"
            >
              {{ field.label }}
              <a-input-number
                v-if="field.type === 'number' || field.type === 'money'"
                size="small"
                class="mt-4 w-full"
                :value="readNumberField(field.key)"
                @update:value="
                  (v: number | null) => setFormFieldValue(field.key, v ?? 0)
                "
              />
              <a-select
                v-else-if="field.options && field.options.length > 0"
                size="small"
                class="mt-4 w-full"
                allow-clear
                :options="
                  field.options.map((opt) => ({ label: opt, value: opt }))
                "
                :value="readStringField(field.key) || undefined"
                @change="
                  (v: unknown) =>
                    setFormFieldValue(field.key, v ? String(v) : '')
                "
              />
              <a-input
                v-else
                size="small"
                class="mt-4"
                :value="readStringField(field.key)"
                @update:value="
                  (v: string) => setFormFieldValue(field.key, String(v))
                "
              />
            </label>
          </div>
        </template>

        <div class="mt-4 flex gap-8">
          <a-button type="primary" class="flex-1" @click="emits('run')">
            <template #icon><Icon name="i-lucide:play" :size="14" /></template>
            运行路径仿真
          </a-button>
          <a-button class="flex-1" @click="emits('validate')">
            <template #icon>
              <Icon name="i-lucide:shield-check" :size="14" />
            </template>
            全面校验
          </a-button>
          <a-button v-if="steps.length > 0" @click="emits('clear')">
            清除高亮
          </a-button>
        </div>
      </div>

      <!-- 校验结果 -->
      <div v-if="issues.length" class="mb-12">
        <h3 class="m-0 mb-7 text-12px font-700 text-primary">校验结果</h3>
        <div
          v-for="issue in issues"
          :key="issue.id"
          class="mb-7 rounded-7 p-9"
          :class="
            issue.level === 'error'
              ? 'bg-error/10 text-error'
              : issue.level === 'warning'
                ? 'bg-warning/10 text-warning'
                : 'bg-success/10 text-success'
          "
        >
          <strong class="block text-12px">{{ issue.title }}</strong>
          <p class="m-0 mt-3 text-11px leading-16px opacity-82">
            {{ issue.description }}
          </p>
        </div>
      </div>

      <!-- 仿真路径结果 -->
      <h3 class="m-0 mb-7 text-12px font-700 text-primary">
        模拟流转路径（共 {{ steps.length }} 步）
      </h3>
      <div
        v-if="!steps.length"
        class="rounded-7 bg-fill p-14 text-center text-12px text-secondary"
      >
        点击「运行路径仿真」，将在流程图画布上高亮命中的分支与节点。
      </div>
      <div v-else class="grid gap-8">
        <div
          v-for="(step, idx) in steps"
          :key="`${step.nodeId}-${idx}`"
          class="grid grid-cols-[24px_minmax(0,1fr)] gap-8 rounded-7 b-1-secondary/60 bg-fill/40 p-8"
        >
          <span
            class="size-24 flex items-center justify-center rounded-full"
            :class="
              step.status === 'passed'
                ? 'bg-success/12 text-success'
                : step.status === 'skipped'
                  ? 'bg-fill text-muted'
                  : 'bg-warning/12 text-warning'
            "
          >
            <Icon
              :name="
                step.status === 'passed'
                  ? 'i-lucide:check'
                  : step.status === 'skipped'
                    ? 'i-lucide:skip-forward'
                    : 'i-lucide:clock'
              "
              :size="13"
            />
          </span>
          <div class="min-w-0">
            <div class="flex items-center gap-6">
              <strong class="truncate text-12px text-main">
                {{ step.title }}
              </strong>
              <a-tag v-if="step.status === 'skipped'" class="m-0!">
                相邻同人跳过
              </a-tag>
            </div>
            <div class="mt-2 text-11px text-secondary leading-16px">
              处理人：{{ step.actor }} · {{ step.reason }}
            </div>
            <div
              v-if="step.actionsTriggered?.length"
              class="mt-5 flex flex-wrap gap-4"
            >
              <span
                v-for="(act, actIdx) in step.actionsTriggered"
                :key="actIdx"
                class="rounded-4 bg-primary/10 px-6 py-1 text-10px text-primary"
              >
                {{ act }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Icon } from '@/components/icon'
import { isNullish } from '@/utils/is'
import { APPROVAL_WORKFLOW_SELECTORS } from '../constants'
import { getSimulationInputValue } from '../utils/assignee'
import type {
  ApprovalFormField,
  ApprovalSimulationInput,
  ApprovalSimulationStep,
} from '../types'
import type { ApprovalValidationIssue } from '../types'

const input = defineModel<ApprovalSimulationInput>('input', { required: true })

const props = withDefaults(
  defineProps<{
    formFields?: readonly ApprovalFormField[]
    issues: readonly ApprovalValidationIssue[]
    steps: readonly ApprovalSimulationStep[]
  }>(),
  { formFields: () => [] }
)

const emits = defineEmits<{
  run: []
  validate: []
  clear: []
}>()

const dynamicFields = computed(() =>
  props.formFields
    .filter(
      (f) =>
        f.type !== 'divider' &&
        f.type !== 'alert' &&
        f.type !== 'uploadFile' &&
        f.type !== 'uploadImage' &&
        f.type !== 'subform'
    )
    .slice(0, 8)
)

function readStringField(key: string): string {
  const val = getSimulationInputValue(input.value, key)
  return isNullish(val) ? '' : String(val)
}

function readNumberField(key: string): number {
  const val = Number(getSimulationInputValue(input.value, key))
  return Number.isFinite(val) ? val : 0
}

function patchInput(patch: Partial<ApprovalSimulationInput>) {
  input.value = {
    ...input.value,
    ...patch,
  }
}

function setFormFieldValue(key: string, value: unknown) {
  input.value = {
    ...input.value,
    formValues: {
      ...input.value.formValues,
      [key]: value,
    },
  }
}
</script>
