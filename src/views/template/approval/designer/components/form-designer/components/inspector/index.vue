<template>
  <aside
    class="min-h-0 flex flex-col overflow-hidden b-l-1-regular bg-container"
  >
    <!-- 顶部上下文栏 -->
    <header
      class="flex flex-none items-center justify-between gap-8 b-b-1-secondary px-12 py-10"
    >
      <div class="min-w-0 flex items-center gap-8">
        <span
          class="size-28 flex shrink-0 items-center justify-center rounded-6 bg-primary/10 text-primary"
        >
          <Icon :name="headerIcon" :size="15" />
        </span>
        <div class="min-w-0">
          <h3 class="m-0 truncate text-14px text-main font-700">
            {{ headerTitle }}
          </h3>
          <p class="m-0 mt-1 truncate text-12px text-secondary">
            {{ headerSubtitle }}
          </p>
        </div>
      </div>
    </header>

    <!-- 主面板切换：组件配置 / 表单配置 -->
    <div class="flex-none b-b-1-secondary px-12 py-8">
      <a-segmented v-model:value="activePanel" block :options="panelTabs" />
    </div>

    <!-- 面板主体 -->
    <div class="min-h-0 flex-1 overflow-y-auto bg-secondary/45 p-10">
      <template v-if="activePanel === 'node'">
        <NodePropsTab
          v-if="selectedNode"
          :node="selectedNode"
          :widget-def="widgetDef"
          :form-schema="formSchema"
          :node-issues="nodeIssues"
          :in-subform="inSubform"
          :all-nodes="allNodes"
          :data-nodes="dataNodes"
          :rules="rules"
          @update-node="
            (nodeId, updater, key) => emits('update-node', nodeId, updater, key)
          "
          @add-rule="emits('add-rule', $event)"
          @update-rule="
            (ruleId, updater, key) => emits('update-rule', ruleId, updater, key)
          "
          @remove-rule="emits('remove-rule', $event)"
        />
        <div
          v-else
          class="flex h-full min-h-260 flex-col items-center justify-center rounded-8 b-1-secondary bg-container px-16 py-32 text-center"
        >
          <span
            class="mb-10 size-40 flex items-center justify-center rounded-full bg-secondary text-secondary"
          >
            <Icon name="i-lucide:mouse-pointer-click" :size="18" />
          </span>
          <div class="text-13px text-main font-600">未选中组件</div>
          <p class="m-0 mt-4 text-12px text-secondary leading-18px">
            点击画布中的任意组件以编辑其属性、布局与校验规则
          </p>
        </div>
      </template>

      <GlobalConfigPanel
        v-else
        :form-config="formConfig"
        :validation-issues="validationIssues"
        :all-nodes="allNodes"
        :data-nodes="dataNodes"
        :rules="rules"
        @select-node="emits('select-node', $event)"
        @update-config="(patch, key) => emits('update-config', patch, key)"
        @apply-uniform-span="emits('apply-uniform-span', $event)"
        @add-rule="emits('add-rule', $event)"
        @update-rule="
          (ruleId, updater, key) => emits('update-rule', ruleId, updater, key)
        "
        @remove-rule="emits('remove-rule', $event)"
      />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { Icon } from '@/components/icon'
import type {
  ApprovalFormSchema,
  FormGridSpan,
  FormLayoutConfig,
  FormLinkageRule,
  FormNodeSchema,
} from '@/components/approval-designer'
import { getWidgetDefinition } from '../../registry'
import type { FormSchemaValidationIssue } from '../../schema'
import GlobalConfigPanel from './global-config-panel.vue'
import NodePropsTab from './node-props-tab.vue'

const props = withDefaults(
  defineProps<{
    selectedNode: FormNodeSchema | null
    formSchema: ApprovalFormSchema
    formConfig: FormLayoutConfig
    allNodes: readonly FormNodeSchema[]
    dataNodes: readonly FormNodeSchema[]
    rules: readonly FormLinkageRule[]
    validationIssues: readonly FormSchemaValidationIssue[]
    inSubform?: boolean
  }>(),
  { inSubform: false }
)

const emits = defineEmits<{
  'select-node': [id: string | null]
  'update-node': [
    nodeId: string,
    updater: (node: FormNodeSchema) => FormNodeSchema,
    coalesceKey?: string,
  ]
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

const activePanel = shallowRef<'node' | 'form'>(
  props.selectedNode ? 'node' : 'form'
)

const panelTabs = [
  { label: '组件配置', value: 'node' },
  { label: '表单配置', value: 'form' },
]

watch(
  () => props.selectedNode?.id ?? null,
  (nodeId) => {
    activePanel.value = nodeId ? 'node' : 'form'
  }
)

const widgetDef = computed(() =>
  getWidgetDefinition(props.selectedNode?.type ?? 'text')
)

const headerIcon = computed(() =>
  activePanel.value === 'node' && props.selectedNode
    ? widgetDef.value.icon
    : 'i-lucide:sliders-horizontal'
)

const headerTitle = computed(() =>
  activePanel.value === 'node' && props.selectedNode
    ? widgetDef.value.label
    : '表单配置'
)

const headerSubtitle = computed(() => {
  if (activePanel.value === 'node' && props.selectedNode) {
    return props.selectedNode.name
      ? `标识：${props.selectedNode.name}`
      : '展示 / 容器组件'
  }
  return `共 ${props.allNodes.length} 个组件 · ${props.rules.length} 条联动`
})

const nodeIssues = computed(() =>
  props.selectedNode
    ? props.validationIssues.filter(
        (issue) => issue.nodeId === props.selectedNode?.id
      )
    : []
)
</script>
