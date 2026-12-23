<template>
  <div class="flex flex-col gap-10">
    <div
      v-if="nodeIssues.length > 0"
      class="rounded-8 b-1-error/30 bg-error/6 px-10 py-8 text-12px text-error"
    >
      <div v-for="issue in nodeIssues" :key="issue.id" class="leading-18px">
        • {{ issue.title }}
      </div>
    </div>

    <!-- 分组 1：基础属性 -->
    <CollapsibleGroup title="基础属性" icon="i-lucide:sliders-horizontal">
      <label
        v-if="widgetDef.capabilities.hasDataBinding"
        class="inspector-field"
      >
        <span class="inspector-label">字段名</span>
        <a-input
          :value="node.name"
          :status="fieldNameError ? 'error' : undefined"
          placeholder="例如：amount"
          @update:value="
            (v: string) =>
              patchNode({ name: sanitizeFieldName(String(v)) }, 'name')
          "
        />
        <span v-if="fieldNameError" class="text-11px text-error leading-16px">
          {{ fieldNameError }}
        </span>
      </label>

      <label class="inspector-field">
        <span class="inspector-label">标题</span>
        <a-input
          :value="node.label"
          placeholder="请输入标题"
          @update:value="
            (v: string) => patchNode({ label: String(v) }, 'label')
          "
        />
      </label>

      <label v-if="widgetDef.category === 'field'" class="inspector-field">
        <span class="inspector-label">标题提示气泡</span>
        <a-input
          :value="node.tooltip ?? ''"
          placeholder="展示在标题旁 ? 图标里的填写说明"
          @update:value="
            (v: string) =>
              patchNode({ tooltip: String(v) || undefined }, 'tooltip')
          "
        />
      </label>

      <label v-if="widgetDef.category === 'field'" class="inspector-field">
        <span class="inspector-label">辅助说明</span>
        <a-input
          :value="node.description ?? ''"
          placeholder="展示在输入框下方的填写提示"
          @update:value="
            (v: string) =>
              patchNode({ description: String(v) || undefined }, 'desc')
          "
        />
      </label>

      <label v-if="widgetDef.capabilities.placeholder" class="inspector-field">
        <span class="inspector-label">占位提示</span>
        <a-input
          :value="String(node.componentProps.placeholder ?? '')"
          placeholder="请输入占位文本"
          @update:value="
            (v: string) =>
              patchComponentProps({ placeholder: String(v) }, 'placeholder')
          "
        />
      </label>

      <!-- 按独立控件插件动态渲染专属属性面板 + 选项管理 -->
      <component
        :is="widgetModule.propsPanel"
        v-if="widgetModule.propsPanel"
        :node="node"
        @patch-props="patchComponentProps"
      />

      <OptionsEditor
        v-if="widgetDef.capabilities.options"
        :node-id="node.id"
        :options="currentOptions"
        :hint="widgetDef.capabilities.optionsHint"
        @change="
          (nextOptions, coalesceKey) =>
            patchComponentProps({ options: nextOptions }, coalesceKey)
        "
      />

      <!-- 自动计算公式（仅顶层/分组内的数字与金额字段） -->
      <div
        v-if="supportsFormula"
        class="rounded-8 b-1-secondary bg-fill/55 p-10 flex flex-col gap-8"
      >
        <div class="flex items-center justify-between gap-6">
          <span class="flex items-center gap-5 text-13px text-main font-600">
            <Icon name="i-lucide:sigma" :size="14" class="text-primary" />
            <span>自动计算公式</span>
          </span>
          <a-button
            v-if="node.formula"
            type="link"
            size="small"
            class="px-4!"
            @click="patchNode({ formula: undefined })"
          >
            清空
          </a-button>
        </div>

        <a-textarea
          :rows="2"
          class="font-mono text-12px!"
          :status="formulaError ? 'error' : undefined"
          :value="node.formula ?? ''"
          placeholder="如：SUM(items.amount) 或 {price} * {qty}"
          @update:value="
            (v: string) =>
              patchNode({ formula: String(v) || undefined }, 'formula')
          "
        />

        <span v-if="formulaError" class="text-11px text-error leading-16px">
          {{ formulaError }}
        </span>
        <span v-else class="text-11px text-muted leading-16px">
          启用后预览态将自动求值并锁定只读，支持 + - *
          /、SUM/AVG/MAX/MIN/COUNT/ROUND
        </span>

        <div
          v-if="formulaTokens.length > 0"
          class="flex flex-wrap items-center gap-4"
        >
          <button
            v-for="token in formulaTokens"
            :key="token.snippet"
            type="button"
            class="cursor-pointer rounded-5 b-1-secondary bg-container px-6 py-2 text-11px text-regular transition-colors hover:(border-primary/50 bg-primary/6 text-primary)"
            @click="appendFormulaSnippet(token.snippet)"
          >
            + {{ token.label }}
          </button>
        </div>
      </div>

      <!-- 类型感知默认值 -->
      <div v-if="supportsDefaultValue && !node.formula" class="inspector-field">
        <span class="inspector-label">默认值</span>
        <a-switch
          v-if="node.type === 'switch'"
          :checked="Boolean(node.defaultValue)"
          @update:checked="(c: boolean) => patchNode({ defaultValue: c })"
        />
        <a-input-number
          v-else-if="['number', 'money', 'slider'].includes(node.type)"
          class="w-full"
          :value="
            typeof node.defaultValue === 'number'
              ? node.defaultValue
              : undefined
          "
          placeholder="默认数值"
          @update:value="
            (v: number | null) =>
              patchNode({ defaultValue: v ?? undefined }, 'defaultValue')
          "
        />
        <a-rate
          v-else-if="node.type === 'rate'"
          :count="Number(node.componentProps.count ?? 5)"
          :allow-half="Boolean(node.componentProps.allowHalf)"
          :value="Number(node.defaultValue ?? 0)"
          @update:value="(v: number) => patchNode({ defaultValue: v })"
        />
        <div v-else-if="node.type === 'color'" class="flex items-center gap-8">
          <input
            type="color"
            class="h-32 w-40 cursor-pointer rounded-4 b-1-regular bg-transparent p-2"
            :value="String(node.defaultValue || '#1677ff')"
            @input="
              (e: Event) =>
                patchNode({
                  defaultValue: (e.target as HTMLInputElement).value,
                })
            "
          />
          <a-input
            :value="String(node.defaultValue || '#1677ff')"
            @update:value="
              (v: string) =>
                patchNode({ defaultValue: String(v) }, 'defaultValue')
            "
          />
        </div>
        <a-select
          v-else-if="node.type === 'select' || node.type === 'radio'"
          allow-clear
          :mode="node.componentProps.multiple ? 'multiple' : undefined"
          :options="currentOptions"
          :value="node.defaultValue"
          placeholder="选择默认值"
          @change="(v: unknown) => patchNode({ defaultValue: v })"
        />
        <a-select
          v-else-if="node.type === 'checkbox'"
          allow-clear
          mode="multiple"
          :options="currentOptions"
          :value="Array.isArray(node.defaultValue) ? node.defaultValue : []"
          placeholder="选择默认勾选项"
          @change="(v: unknown) => patchNode({ defaultValue: v })"
        />
        <a-input
          v-else
          :value="
            node.defaultValue === undefined ? '' : String(node.defaultValue)
          "
          placeholder="可选默认值"
          @update:value="
            (v: string) =>
              patchNode(
                { defaultValue: String(v) || undefined },
                'defaultValue'
              )
          "
        />
      </div>
    </CollapsibleGroup>

    <!-- 分组 2：交互状态 -->
    <CollapsibleGroup
      v-if="widgetDef.category === 'field'"
      title="交互状态"
      icon="i-lucide:toggle-left"
      :default-expanded="false"
    >
      <div v-if="widgetDef.capabilities.multiple" class="inspector-switch-row">
        <span>允许开启多选</span>
        <a-switch
          :checked="Boolean(node.componentProps.multiple)"
          @update:checked="(c: boolean) => patchComponentProps({ multiple: c })"
        />
      </div>
      <div v-if="widgetDef.capabilities.clearable" class="inspector-switch-row">
        <span>允许清空内容</span>
        <a-switch
          :checked="node.componentProps.allowClear !== false"
          @update:checked="
            (c: boolean) => patchComponentProps({ allowClear: c })
          "
        />
      </div>
      <div class="inspector-switch-row">
        <span>只读</span>
        <a-switch
          :checked="Boolean(node.state?.readonly)"
          @update:checked="(c: boolean) => patchState({ readonly: c })"
        />
      </div>
      <div class="inspector-switch-row">
        <span>禁用</span>
        <a-switch
          :checked="Boolean(node.state?.disabled)"
          @update:checked="(c: boolean) => patchState({ disabled: c })"
        />
      </div>
      <div class="inspector-switch-row">
        <span class="flex items-center gap-4">
          <span>默认隐藏</span>
          <a-tooltip title="隐藏后默认不展示，可由联动规则触发显示">
            <Icon name="i-lucide:circle-help" :size="13" class="text-muted" />
          </a-tooltip>
        </span>
        <a-switch
          :checked="Boolean(node.state?.hidden)"
          @update:checked="(c: boolean) => patchState({ hidden: c })"
        />
      </div>
    </CollapsibleGroup>

    <!-- 分组 3：布局设置 -->
    <CollapsibleGroup title="布局设置" icon="i-lucide:layout-grid">
      <div class="inspector-field">
        <div class="flex items-center justify-between">
          <span class="inspector-label">24 栅格宽度占比</span>
          <span class="text-12px text-muted tabular-nums">
            {{ spanLabelMap[node.layout.span] }}
          </span>
        </div>
        <div class="grid grid-cols-5 gap-4">
          <button
            v-for="preset in QUICK_SPAN_PRESETS"
            :key="preset.span"
            type="button"
            class="h-26 cursor-pointer rounded-5 b-1 text-11px font-500 transition-colors"
            :class="
              node.layout.span === preset.span
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-secondary bg-fill/45 text-secondary hover:(border-primary/45 text-main)'
            "
            @click="patchLayout({ span: preset.span }, 'span')"
          >
            {{ preset.label }}
          </button>
        </div>
        <div class="px-6">
          <a-slider
            :min="6"
            :max="24"
            :step="null"
            :marks="spanMarks"
            :tooltip="{ formatter: formatSpanTooltip }"
            :value="node.layout.span"
            @update:value="handleSpanChange"
          />
        </div>
      </div>

      <div v-if="widgetDef.category === 'field'" class="inspector-switch-row">
        <span>隐藏字段标签</span>
        <a-switch
          :checked="Boolean(node.layout.labelHidden)"
          @update:checked="(c: boolean) => patchLayout({ labelHidden: c })"
        />
      </div>

      <template
        v-if="
          widgetDef.category === 'field' &&
          !inSubform &&
          !node.layout.labelHidden
        "
      >
        <div class="inspector-switch-row">
          <span>自定义标签宽度</span>
          <a-switch
            :checked="typeof node.layout.labelWidth === 'number'"
            @update:checked="
              (c: boolean) => patchLayout({ labelWidth: c ? 104 : undefined })
            "
          />
        </div>
        <div
          v-if="typeof node.layout.labelWidth === 'number'"
          class="inspector-field"
        >
          <div class="flex items-center justify-between">
            <span class="inspector-label">当前标签宽度</span>
            <span class="text-12px text-muted tabular-nums">
              {{ node.layout.labelWidth }}px
            </span>
          </div>
          <div class="px-6">
            <a-slider
              :min="64"
              :max="200"
              :step="4"
              :value="node.layout.labelWidth"
              @update:value="
                (v: number) => patchLayout({ labelWidth: v }, 'labelWidth')
              "
            />
          </div>
        </div>
      </template>
    </CollapsibleGroup>

    <!-- 分组 4：校验规则 -->
    <CollapsibleGroup
      v-if="widgetDef.capabilities.hasDataBinding"
      title="校验规则"
      icon="i-lucide:shield-check"
    >
      <div class="inspector-switch-row">
        <span>必填校验</span>
        <a-switch
          :checked="Boolean(node.validation?.required)"
          @update:checked="(c: boolean) => patchValidation({ required: c })"
        />
      </div>

      <label v-if="node.validation?.required" class="inspector-field">
        <span class="inspector-label">自定义必填提示</span>
        <a-input
          :value="node.validation?.requiredMessage ?? ''"
          :placeholder="`请填写${node.label}`"
          @update:value="
            (v: string) =>
              patchValidation(
                { requiredMessage: String(v) || undefined },
                'requiredMessage'
              )
          "
        />
      </label>

      <div
        v-if="widgetDef.capabilities.textLength"
        class="grid grid-cols-2 gap-8"
      >
        <label class="inspector-field">
          <span class="inspector-label">最小字数</span>
          <a-input-number
            class="w-full"
            :min="0"
            :value="node.validation?.minLength"
            @update:value="
              (v: number | null) =>
                patchValidation({ minLength: v ?? undefined })
            "
          />
        </label>
        <label class="inspector-field">
          <span class="inspector-label">最大字数</span>
          <a-input-number
            class="w-full"
            :min="1"
            :value="node.validation?.maxLength"
            @update:value="
              (v: number | null) =>
                patchValidation({ maxLength: v ?? undefined })
            "
          />
        </label>
      </div>

      <div v-if="widgetDef.capabilities.numeric" class="grid grid-cols-2 gap-8">
        <label class="inspector-field">
          <span class="inspector-label">最小值</span>
          <a-input-number
            class="w-full"
            :value="node.validation?.min"
            @update:value="
              (v: number | null) => patchValidation({ min: v ?? undefined })
            "
          />
        </label>
        <label class="inspector-field">
          <span class="inspector-label">最大值</span>
          <a-input-number
            class="w-full"
            :value="node.validation?.max"
            @update:value="
              (v: number | null) => patchValidation({ max: v ?? undefined })
            "
          />
        </label>
      </div>

      <template v-if="widgetDef.capabilities.pattern">
        <div class="inspector-field">
          <span class="inspector-label">内置格式校验</span>
          <a-select
            allow-clear
            placeholder="无（不限制格式）"
            :options="presetOptions"
            :value="node.validation?.preset"
            @change="
              (v: unknown) =>
                patchValidation({
                  preset: (v as FormValidationPreset) || undefined,
                })
            "
          />
        </div>

        <label class="inspector-field">
          <span class="inspector-label">自定义正则表达式</span>
          <a-input
            :value="node.validation?.pattern ?? ''"
            placeholder="例如：^[A-Z0-9-]{4,20}$"
            @update:value="
              (v: string) =>
                patchValidation({ pattern: String(v) || undefined }, 'pattern')
            "
          />
        </label>

        <label v-if="node.validation?.pattern" class="inspector-field">
          <span class="inspector-label">正则不匹配提示</span>
          <a-input
            :value="node.validation?.patternMessage ?? ''"
            placeholder="格式不符合要求"
            @update:value="
              (v: string) =>
                patchValidation(
                  { patternMessage: String(v) || undefined },
                  'patternMessage'
                )
            "
          />
        </label>
      </template>
    </CollapsibleGroup>

    <!-- 分组 5：条件联动 -->
    <CollapsibleGroup
      title="条件联动"
      icon="i-lucide:git-branch"
      :default-expanded="relatedRuleCount > 0"
    >
      <template v-if="rules.length > 0" #extra>
        <a-tag color="blue" class="ml-auto mr-4!">
          {{
            relatedRuleCount > 0
              ? `${relatedRuleCount} 条关联`
              : `${rules.length} 条`
          }}
        </a-tag>
      </template>

      <LinkageRulesTab
        :selected-node-id="node.id"
        :selected-node-name="node.name"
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
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'
import type {
  ApprovalFormSchema,
  FormFieldState,
  FormFieldValidation,
  FormGridSpan,
  FormLinkageRule,
  FormNodeLayout,
  FormNodeSchema,
  FormOptionItem,
  FormValidationPreset,
} from '@/components/approval-designer'
import { validateFormula } from '../../formula'
import { getWidgetModule, VALIDATION_PRESETS } from '../../widgets'
import type { FieldWidgetDefinition } from '../../widgets'
import { normalizeOptions, sanitizeFieldName } from '../../schema'
import type { FormSchemaValidationIssue } from '../../schema'
import CollapsibleGroup from './collapsible-group.vue'
import LinkageRulesTab from './linkage-rules-tab.vue'
import OptionsEditor from './options-editor.vue'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 当前选中节点
     */
    node: FormNodeSchema
    /**
     * @desc 节点对应的组件元数据定义
     */
    widgetDef: FieldWidgetDefinition
    /**
     * @desc 当前完整表单 Schema（用于公式变量引用与实时语法校验）
     */
    formSchema: ApprovalFormSchema
    /**
     * @desc 当前节点的校验问题列表
     */
    nodeIssues: readonly FormSchemaValidationIssue[]
    /**
     * @desc 全量节点列表（供条件联动选择动作目标）
     */
    allNodes: readonly FormNodeSchema[]
    /**
     * @desc 顶层数据字段列表（供条件联动选择监听字段）
     */
    dataNodes: readonly FormNodeSchema[]
    /**
     * @desc 表单联动规则列表
     */
    rules: readonly FormLinkageRule[]
    /**
     * @desc 当前节点是否位于明细子表内
     */
    inSubform?: boolean
  }>(),
  { inSubform: false }
)

const emits = defineEmits<{
  'update-node': [
    nodeId: string,
    updater: (node: FormNodeSchema) => FormNodeSchema,
    coalesceKey?: string,
  ]
  'add-rule': [targetId?: string]
  'update-rule': [
    ruleId: string,
    updater: (rule: FormLinkageRule) => FormLinkageRule,
    coalesceKey?: string,
  ]
  'remove-rule': [ruleId: string]
}>()

const relatedRuleCount = computed(
  () =>
    props.rules.filter(
      (rule) =>
        rule.actions.some((act) => act.targetId === props.node.id) ||
        (Boolean(props.node.name) &&
          rule.when.conditions.some((cond) => cond.field === props.node.name))
    ).length
)

const QUICK_SPAN_PRESETS: readonly { label: string; span: FormGridSpan }[] = [
  { label: '1/4', span: 6 },
  { label: '1/3', span: 8 },
  { label: '1/2', span: 12 },
  { label: '2/3', span: 16 },
  { label: '整行', span: 24 },
]

const fieldNameError = computed(
  () =>
    props.nodeIssues.find(
      (issue) => issue.level === 'error' && issue.title.includes('字段名')
    )?.title ?? ''
)

const spanMarks: Record<FormGridSpan, string> = {
  6: '6',
  8: '8',
  12: '12',
  16: '16',
  18: '18',
  24: '24',
}

const spanLabelMap: Record<FormGridSpan, string> = {
  6: '1/4 (6)',
  8: '1/3 (8)',
  12: '1/2 (12)',
  16: '2/3 (16)',
  18: '3/4 (18)',
  24: '整行 (24)',
}

const presetOptions = VALIDATION_PRESETS.map((item) => ({
  label: item.label,
  value: item.value,
}))

const widgetModule = computed(() => getWidgetModule(props.node.type))

const currentOptions = computed<FormOptionItem[]>(() =>
  normalizeOptions(props.node.componentProps.options)
)

const supportsFormula = computed(
  () =>
    !props.inSubform && Boolean(props.widgetDef.capabilities.supportsFormula)
)

const formulaError = computed(() =>
  supportsFormula.value && props.node.formula?.trim()
    ? validateFormula(props.node.formula, props.formSchema, props.node.name)
    : null
)

const formulaTokens = computed(() => {
  if (!supportsFormula.value) return []
  const tokens: { label: string; snippet: string }[] = []
  const walk = (nodes: readonly FormNodeSchema[]) => {
    for (const item of nodes) {
      if (item.type === 'section') {
        if (item.children?.length) walk(item.children)
        continue
      }
      if (item.type === 'subform' && item.name) {
        for (const col of item.children ?? []) {
          if ((col.type === 'number' || col.type === 'money') && col.name) {
            tokens.push({
              label: `SUM(${item.label}.${col.label})`,
              snippet: `SUM(${item.name}.${col.name})`,
            })
          }
        }
        tokens.push({
          label: `COUNT(${item.label})`,
          snippet: `COUNT(${item.name})`,
        })
        continue
      }
      if (
        item.id !== props.node.id &&
        item.name &&
        ['number', 'money', 'slider', 'rate'].includes(item.type)
      ) {
        tokens.push({
          label: item.label,
          snippet: `{${item.name}}`,
        })
      }
    }
  }
  walk(props.formSchema.fields)
  return tokens
})

function appendFormulaSnippet(snippet: string) {
  const current = (props.node.formula ?? '').trim()
  const next = current ? `${current} + ${snippet}` : snippet
  patchNode({ formula: next }, 'formula')
}

const supportsDefaultValue = computed(() =>
  Boolean(props.widgetDef.capabilities.supportsDefaultValue)
)

function isFormGridSpan(value: number): value is FormGridSpan {
  return value in spanLabelMap
}

function formatSpanTooltip(value?: number) {
  if (typeof value === 'number' && isFormGridSpan(value)) {
    return spanLabelMap[value]
  }
  return value ?? ''
}

function handleSpanChange(value: number | number[]) {
  const next = Array.isArray(value) ? value[0] : value
  if (typeof next === 'number' && isFormGridSpan(next)) {
    patchLayout({ span: next }, 'span')
  }
}

function patchNode(patch: Partial<FormNodeSchema>, coalesceKey?: string) {
  emits(
    'update-node',
    props.node.id,
    (current) => ({ ...current, ...patch }),
    coalesceKey
  )
}

function patchComponentProps(
  patch: Record<string, unknown>,
  coalesceKey?: string
) {
  emits(
    'update-node',
    props.node.id,
    (current) => ({
      ...current,
      componentProps: { ...current.componentProps, ...patch },
    }),
    coalesceKey
  )
}

function patchLayout(patch: Partial<FormNodeLayout>, coalesceKey?: string) {
  emits(
    'update-node',
    props.node.id,
    (current) => ({ ...current, layout: { ...current.layout, ...patch } }),
    coalesceKey
  )
}

function patchState(patch: Partial<FormFieldState>) {
  emits('update-node', props.node.id, (current) => ({
    ...current,
    state: { ...current.state, ...patch },
  }))
}

function patchValidation(
  patch: Partial<FormFieldValidation>,
  coalesceKey?: string
) {
  emits(
    'update-node',
    props.node.id,
    (current) => ({
      ...current,
      validation: { ...current.validation, ...patch },
    }),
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

:deep(.ant-slider-with-marks) {
  margin-bottom: 20px;
}
</style>
