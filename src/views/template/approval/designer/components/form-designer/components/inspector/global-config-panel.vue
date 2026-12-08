<template>
  <div class="min-h-0 flex-1 overflow-y-auto p-10 flex flex-col gap-4">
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
import { computed } from 'vue'
import type {
  FormGridSpan,
  FormLayoutConfig,
} from '@/components/approval-designer'
import type { FormSchemaValidationIssue } from '../../schema'
import CollapsibleGroup from './collapsible-group.vue'

const props = defineProps<{
  /**
   * @desc 表单全局布局配置
   */
  formConfig: FormLayoutConfig
  /**
   * @desc 全表校验诊断问题列表
   */
  validationIssues: readonly FormSchemaValidationIssue[]
}>()

const emits = defineEmits<{
  'select-node': [id: string | null]
  'open-rules': []
  'update-config': [patch: Partial<FormLayoutConfig>, coalesceKey?: string]
  'apply-uniform-span': [span: FormGridSpan]
}>()

function handleIssueClick(issue: FormSchemaValidationIssue) {
  if (issue.nodeId) {
    emits('select-node', issue.nodeId)
  } else if (issue.ruleId) {
    emits('open-rules')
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
</script>

<style scoped>
.inspector-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.inspector-label {
  font-size: 13px;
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
