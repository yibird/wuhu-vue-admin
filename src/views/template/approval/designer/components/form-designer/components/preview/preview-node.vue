<template>
  <div v-if="runtime.visible" class="min-w-0" :style="nodeGridStyle">
    <!-- 1. 容器类控件动态渲染（分组区块 / 明细子表） -->
    <component
      :is="widgetModule.previewComponent"
      v-if="
        widgetModule.category === 'container' && widgetModule.previewComponent
      "
      :node="node"
      :form-config="formConfig"
      :is-mobile="isMobile"
      :collapsed="collapsedSections.has(node.id)"
      :rows="subformRows"
      :control-size="formConfig.size"
      :resolve-renderer="resolveWidgetRenderer"
      :required="runtime.required"
      :disabled="runtime.disabled || runtime.readonly"
      :error-message="fieldErrors[node.id]"
      :cell-errors="cellErrors"
      @toggle-section="emits('toggle-section', node.id)"
      @add-row="emits('add-subform-row', node)"
      @duplicate-row="
        (rowIdx: number) => emits('duplicate-subform-row', node, rowIdx)
      "
      @remove-row="
        (rowIdx: number) => emits('remove-subform-row', node, rowIdx)
      "
      @update-cell="
        (rowIdx: number, colName: string, val: unknown) =>
          emits('update-subform-cell', node, rowIdx, colName, val)
      "
    >
      <PreviewNode
        v-for="child in node.children ?? []"
        :key="child.id"
        :node="child"
        :form-config="formConfig"
        :is-vertical="isVertical"
        :is-mobile="isMobile"
        :form-data="formData"
        :field-errors="fieldErrors"
        :cell-errors="cellErrors"
        :runtime-map="runtimeMap"
        :collapsed-sections="collapsedSections"
        @toggle-section="emits('toggle-section', $event)"
        @update-field="(target, val) => emits('update-field', target, val)"
        @add-subform-row="emits('add-subform-row', $event)"
        @duplicate-subform-row="
          (target, rowIdx) => emits('duplicate-subform-row', target, rowIdx)
        "
        @remove-subform-row="
          (target, rowIdx) => emits('remove-subform-row', target, rowIdx)
        "
        @update-subform-cell="
          (target, rowIdx, colName, val) =>
            emits('update-subform-cell', target, rowIdx, colName, val)
        "
      />
    </component>

    <!-- 2. 纯展示类控件动态渲染（分割线 / 提示说明） -->
    <component
      :is="widgetModule.render"
      v-else-if="widgetModule.category === 'display' && widgetModule.render"
      mode="preview"
      :node="node"
      :size="formConfig.size"
    />

    <!-- 3. 普通数据字段（统一 FormItem + 动态控件渲染） -->
    <a-form-item
      v-else
      class="mb-0!"
      :layout="isVertical ? 'vertical' : 'horizontal'"
      :required="runtime.required"
      :colon="isVertical ? false : formConfig.colon"
      :label-col="
        isVertical
          ? undefined
          : {
              style: {
                width: `${node.layout.labelWidth ?? formConfig.labelWidth}px`,
                maxWidth: '48%',
              },
            }
      "
      :validate-status="fieldErrors[node.id] ? 'error' : undefined"
      :help="fieldErrors[node.id] || node.description || undefined"
    >
      <template v-if="!node.layout.labelHidden" #label>
        <span class="inline-flex items-center gap-4">
          <span>{{ node.label }}</span>
          <a-tooltip v-if="node.tooltip" :title="node.tooltip">
            <Icon
              name="i-lucide:circle-help"
              :size="13"
              class="shrink-0 text-muted"
            />
          </a-tooltip>
        </span>
      </template>
      <component
        :is="widgetModule.render"
        mode="preview"
        :node="node"
        :value="fieldValue"
        :size="formConfig.size"
        :disabled="runtime.disabled || runtime.readonly"
        @update:value="(next: unknown) => emits('update-field', node, next)"
      />
    </a-form-item>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'
import type {
  FormLayoutConfig,
  FormNodeSchema,
} from '@/components/approval-designer'
import type { EvaluatedFieldRuntime } from '../../schema'
import { getWidgetModule, resolveWidgetRenderer } from '../../widgets'

defineOptions({ name: 'PreviewNode' })

const props = defineProps<{
  node: FormNodeSchema
  formConfig: FormLayoutConfig
  isVertical: boolean
  isMobile: boolean
  formData: Record<string, unknown>
  fieldErrors: Record<string, string>
  cellErrors: Record<string, string>
  runtimeMap: Readonly<Record<string, EvaluatedFieldRuntime>>
  collapsedSections: ReadonlySet<string>
}>()

const emits = defineEmits<{
  'toggle-section': [nodeId: string]
  'update-field': [node: FormNodeSchema, value: unknown]
  'add-subform-row': [node: FormNodeSchema]
  'duplicate-subform-row': [node: FormNodeSchema, rowIdx: number]
  'remove-subform-row': [node: FormNodeSchema, rowIdx: number]
  'update-subform-cell': [
    node: FormNodeSchema,
    rowIdx: number,
    colName: string,
    value: unknown,
  ]
}>()

const widgetModule = computed(() => getWidgetModule(props.node.type))

const runtime = computed<EvaluatedFieldRuntime>(
  () =>
    props.runtimeMap[props.node.id] ?? {
      visible: true,
      required: false,
      disabled: false,
      readonly: false,
    }
)

const span = computed(() => (props.isMobile ? 24 : props.node.layout.span))

const nodeGridStyle = computed(() => {
  if (props.isMobile) {
    return { gridColumn: '1 / -1' }
  }
  return {
    gridColumn: `span ${span.value} / span ${span.value}`,
    paddingInline: `${props.formConfig.gutter / 2}px`,
  }
})

const fieldValue = computed(() =>
  props.node.name ? props.formData[props.node.name] : undefined
)

const subformRows = computed<Record<string, unknown>[]>(() => {
  if (!props.node.name) return []
  const list = props.formData[props.node.name]
  return Array.isArray(list) ? (list as Record<string, unknown>[]) : []
})
</script>
