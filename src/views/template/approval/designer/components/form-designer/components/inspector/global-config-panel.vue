<template>
  <div class="flex flex-col gap-10">
    <CollapsibleGroup title="排版与外观" icon="i-lucide:layout-template">
      <div class="inspector-field">
        <span class="inspector-label">标签布局方式</span>
        <a-segmented
          block
          :options="layoutOptions"
          :value="formConfig.layout"
          @change="
            (v: unknown) =>
              emits('update-config', {
                layout: v === 'vertical' ? 'vertical' : 'horizontal',
              })
          "
        />
      </div>

      <div v-if="formConfig.layout === 'horizontal'" class="inspector-field">
        <div class="flex items-center justify-between">
          <span class="inspector-label">标签宽度</span>
          <span class="text-12px text-muted tabular-nums">
            {{ formConfig.labelWidth }}px
          </span>
        </div>
        <div class="px-6">
          <a-slider
            :min="64"
            :max="180"
            :step="4"
            :value="formConfig.labelWidth"
            @update:value="
              (v: number) =>
                emits('update-config', { labelWidth: v }, 'labelWidth')
            "
          />
        </div>
      </div>

      <div v-if="formConfig.layout === 'horizontal'" class="inspector-field">
        <span class="inspector-label">标签对齐</span>
        <a-segmented
          block
          :options="labelAlignOptions"
          :value="formConfig.labelAlign"
          @change="
            (v: unknown) =>
              emits('update-config', {
                labelAlign: v === 'left' ? 'left' : 'right',
              })
          "
        />
      </div>

      <div class="inspector-field">
        <span class="inspector-label">控件尺寸</span>
        <a-segmented
          block
          :options="sizeOptions"
          :value="formConfig.size"
          @change="
            (v: unknown) =>
              emits('update-config', {
                size: v as FormLayoutConfig['size'],
              })
          "
        />
      </div>

      <div class="inspector-field">
        <div class="flex items-center justify-between">
          <span class="inspector-label">栅格列间距</span>
          <span class="text-12px text-muted tabular-nums">
            {{ formConfig.gutter }}px
          </span>
        </div>
        <div class="px-6">
          <a-slider
            :min="8"
            :max="32"
            :step="4"
            :value="formConfig.gutter"
            @update:value="
              (v: number) => emits('update-config', { gutter: v }, 'gutter')
            "
          />
        </div>
      </div>

      <div
        v-if="formConfig.layout === 'horizontal'"
        class="inspector-switch-row"
      >
        <span>显示标签冒号</span>
        <a-switch
          :checked="formConfig.colon"
          @update:checked="(c: boolean) => emits('update-config', { colon: c })"
        />
      </div>

      <div class="inspector-field">
        <span class="inspector-label">一键批量排版（全表普通字段）</span>
        <div class="grid grid-cols-3 gap-6">
          <button
            v-for="preset in UNIFORM_SPAN_PRESETS"
            :key="preset.span"
            type="button"
            class="h-28 cursor-pointer rounded-6 b-1-secondary bg-fill/45 text-12px text-regular font-500 transition-colors hover:(border-primary/50 bg-primary/6 text-primary)"
            @click="emits('apply-uniform-span', preset.span)"
          >
            {{ preset.label }}
          </button>
        </div>
      </div>
    </CollapsibleGroup>

    <CollapsibleGroup title="单据编号规则" icon="i-lucide:hash">
      <div class="inspector-switch-row">
        <span>启用自动单据编号</span>
        <a-switch
          :checked="serialConfig.enabled"
          @update:checked="(c: boolean) => updateSerialNumber({ enabled: c })"
        />
      </div>

      <template v-if="serialConfig.enabled">
        <div
          class="flex items-center justify-between gap-8 rounded-6 primary-tinted px-10 py-7 text-12px"
        >
          <span class="text-secondary">编号预览</span>
          <strong class="font-mono text-13px text-primary">
            {{ serialPreview }}
          </strong>
        </div>

        <div class="grid grid-cols-2 gap-8">
          <label class="inspector-field">
            <span class="inspector-label">固定前缀</span>
            <a-input
              :value="serialConfig.prefix"
              :maxlength="12"
              placeholder="如 BX / CG"
              @update:value="
                (v: string) =>
                  updateSerialNumber({ prefix: String(v) }, 'serialPrefix')
              "
            />
          </label>
          <div class="inspector-field">
            <span class="inspector-label">分隔符</span>
            <a-select
              :options="separatorOptions"
              :value="serialConfig.separator"
              @change="
                (v: unknown) =>
                  updateSerialNumber({
                    separator: v as FormSerialNumberConfig['separator'],
                  })
              "
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-8">
          <div class="inspector-field">
            <span class="inspector-label">日期段格式</span>
            <a-select
              :options="dateFormatOptions"
              :value="serialConfig.dateFormat"
              @change="
                (v: unknown) =>
                  updateSerialNumber({
                    dateFormat: v as FormSerialNumberConfig['dateFormat'],
                  })
              "
            />
          </div>
          <label class="inspector-field">
            <span class="inspector-label">流水号位数</span>
            <a-input-number
              class="w-full"
              :min="3"
              :max="8"
              :value="serialConfig.digits"
              @update:value="
                (v: number | null) => updateSerialNumber({ digits: v ?? 4 })
              "
            />
          </label>
        </div>

        <div class="inspector-field">
          <span class="inspector-label">流水重置周期</span>
          <a-segmented
            block
            :options="resetCycleOptions"
            :value="serialConfig.resetCycle"
            @change="
              (v: unknown) =>
                updateSerialNumber({
                  resetCycle: v as FormSerialNumberConfig['resetCycle'],
                })
            "
          />
        </div>
      </template>
    </CollapsibleGroup>

    <CollapsibleGroup title="提交按钮" icon="i-lucide:send-horizontal">
      <div class="inspector-switch-row">
        <span>显示提交按钮</span>
        <a-switch
          :checked="Boolean(formConfig.showSubmitButton)"
          @update:checked="
            (c: boolean) => emits('update-config', { showSubmitButton: c })
          "
        />
      </div>

      <template v-if="formConfig.showSubmitButton">
        <label class="inspector-field">
          <span class="inspector-label">提交按钮文案</span>
          <a-input
            :value="formConfig.submitText"
            placeholder="提交审批"
            @update:value="
              (v: string) =>
                emits('update-config', { submitText: String(v) }, 'submitText')
            "
          />
        </label>

        <div class="inspector-field">
          <span class="inspector-label">按钮位置</span>
          <a-segmented
            block
            :options="submitAlignOptions"
            :value="formConfig.submitAlign ?? 'right'"
            @change="
              (v: unknown) =>
                emits('update-config', {
                  submitAlign: v as NonNullable<
                    FormLayoutConfig['submitAlign']
                  >,
                })
            "
          />
        </div>

        <div class="inspector-switch-row">
          <span>显示重置按钮</span>
          <a-switch
            :checked="Boolean(formConfig.showResetButton)"
            @update:checked="
              (c: boolean) => emits('update-config', { showResetButton: c })
            "
          />
        </div>

        <label v-if="formConfig.showResetButton" class="inspector-field">
          <span class="inspector-label">重置按钮文案</span>
          <a-input
            :value="formConfig.resetText ?? '重置'"
            placeholder="重置"
            @update:value="
              (v: string) =>
                emits('update-config', { resetText: String(v) }, 'resetText')
            "
          />
        </label>
      </template>
    </CollapsibleGroup>

    <!-- 条件联动规则 -->
    <CollapsibleGroup
      ref="linkageGroupRef"
      title="条件联动"
      icon="i-lucide:git-branch"
      :default-expanded="rules.length > 0"
    >
      <template v-if="rules.length > 0" #extra>
        <a-tag color="blue" class="ml-auto mr-4!">
          {{ rules.length }} 条
        </a-tag>
      </template>

      <LinkageRulesTab
        :all-nodes="allNodes"
        :data-nodes="dataNodes"
        :rules="rules"
        @add-rule="emits('add-rule', $event)"
        @update-rule="
          (ruleId, updater, key) => emits('update-rule', ruleId, updater, key)
        "
        @remove-rule="emits('remove-rule', $event)"
      />
    </CollapsibleGroup>

    <!-- 表单校验体检 -->
    <CollapsibleGroup title="表单体检" icon="i-lucide:clipboard-check">
      <template #extra>
        <a-tag
          :color="errorCount > 0 ? 'error' : 'success'"
          class="ml-auto mr-4!"
        >
          {{ errorCount > 0 ? `${errorCount} 项阻塞` : '通过' }}
        </a-tag>
      </template>

      <p
        v-if="validationIssues.length === 0"
        class="m-0 text-13px text-secondary leading-20px"
      >
        当前表单结构、字段标识与校验规则均符合规范。
      </p>

      <div v-else class="flex flex-col gap-6">
        <button
          v-for="issue in validationIssues"
          :key="issue.id"
          type="button"
          class="w-full cursor-pointer rounded-6 b-1-secondary bg-container p-10 text-left transition-colors hover:border-primary/45"
          @click="handleIssueClick(issue)"
        >
          <div class="flex items-center gap-6">
            <span
              class="size-6 shrink-0 rounded-full"
              :class="issue.level === 'error' ? 'bg-error' : 'bg-warning'"
            />
            <span class="truncate text-13px text-main font-600">
              {{ issue.title }}
            </span>
          </div>
          <p class="m-0 mt-4 text-12px text-secondary leading-18px">
            {{ issue.description }}
          </p>
        </button>
      </div>
    </CollapsibleGroup>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatSerialNumberPreview } from '@/components/approval-designer'
import type {
  FormGridSpan,
  FormLayoutConfig,
  FormLinkageRule,
  FormNodeSchema,
  FormSerialNumberConfig,
} from '@/components/approval-designer'
import type { FormSchemaValidationIssue } from '../../schema'
import CollapsibleGroup from './collapsible-group.vue'
import LinkageRulesTab from './linkage-rules-tab.vue'

const props = defineProps<{
  /**
   * @desc 表单全局布局配置
   */
  formConfig: FormLayoutConfig
  /**
   * @desc 全表校验诊断问题列表
   */
  validationIssues: readonly FormSchemaValidationIssue[]
  /**
   * @desc 全量节点列表（供联动动作选择目标）
   */
  allNodes: readonly FormNodeSchema[]
  /**
   * @desc 顶层数据字段列表（供联动条件选择字段）
   */
  dataNodes: readonly FormNodeSchema[]
  /**
   * @desc 表单条件联动规则列表
   */
  rules: readonly FormLinkageRule[]
}>()

const emits = defineEmits<{
  'select-node': [id: string | null]
  'update-config': [patch: Partial<FormLayoutConfig>, coalesceKey?: string]
  'apply-uniform-span': [span: FormGridSpan]
  'add-rule': [targetId?: string]
  'update-rule': [
    ruleId: string,
    updater: (rule: FormLinkageRule) => FormLinkageRule,
    coalesceKey?: string,
  ]
  'remove-rule': [ruleId: string]
}>()

const linkageGroupRef = ref<InstanceType<typeof CollapsibleGroup>>()

function handleIssueClick(issue: FormSchemaValidationIssue) {
  if (issue.nodeId) {
    emits('select-node', issue.nodeId)
  } else if (issue.ruleId) {
    linkageGroupRef.value?.expandAndScroll()
  }
}

const UNIFORM_SPAN_PRESETS: readonly { label: string; span: FormGridSpan }[] = [
  { label: '单列 (24)', span: 24 },
  { label: '双列 (12)', span: 12 },
  { label: '三列 (8)', span: 8 },
]

const layoutOptions = [
  { label: '水平排列', value: 'horizontal' },
  { label: '垂直排列', value: 'vertical' },
]

const labelAlignOptions = [
  { label: '右对齐', value: 'right' },
  { label: '左对齐', value: 'left' },
]

const sizeOptions = [
  { label: '紧凑', value: 'small' },
  { label: '标准', value: 'middle' },
  { label: '宽松', value: 'large' },
]

const submitAlignOptions = [
  { label: '左对齐', value: 'left' },
  { label: '居中', value: 'center' },
  { label: '右对齐', value: 'right' },
  { label: '通栏', value: 'block' },
]

const errorCount = computed(
  () => props.validationIssues.filter((i) => i.level === 'error').length
)

const serialConfig = computed<FormSerialNumberConfig>(
  () => props.formConfig.serialNumber
)

const serialPreview = computed(() =>
  formatSerialNumberPreview(serialConfig.value, 1)
)

const dateFormatOptions = [
  { label: '年月 (YYYYMM)', value: 'YYYYMM' },
  { label: '年月日 (YYYYMMDD)', value: 'YYYYMMDD' },
  { label: '年份 (YYYY)', value: 'YYYY' },
  { label: '不带日期', value: 'none' },
]

const separatorOptions = [
  { label: '短横线 (-)', value: '-' },
  { label: '斜杠 (/)', value: '/' },
  { label: '无分隔符', value: '' },
]

const resetCycleOptions = [
  { label: '按月', value: 'monthly' },
  { label: '按年', value: 'yearly' },
  { label: '按日', value: 'daily' },
  { label: '不重置', value: 'never' },
]

function updateSerialNumber(
  patch: Partial<FormSerialNumberConfig>,
  coalesceKey?: string
) {
  emits(
    'update-config',
    {
      serialNumber: {
        ...serialConfig.value,
        ...patch,
      },
    },
    coalesceKey
  )
}
</script>

<style scoped>
.inspector-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.inspector-label {
  font-size: 12px;
  font-weight: 500;
  color: rgb(var(--w-text-secondary));
}

.inspector-switch-row {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  color: rgb(var(--w-text-regular));
}
</style>
