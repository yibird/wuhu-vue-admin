<template>
  <aside
    class="min-h-0 flex flex-col overflow-hidden b-l-1-regular bg-container"
  >
    <!-- 顶部上下文栏 -->
    <header
      class="flex flex-none items-center justify-between gap-8 b-b-1-secondary px-12 py-10"
    >
      <div class="min-w-0 flex items-center gap-7">
        <span
          class="size-26 flex shrink-0 items-center justify-center rounded-6 bg-primary/10 text-primary"
        >
          <Icon
            :name="
              selectedNode ? widgetDef.icon : 'i-lucide:sliders-horizontal'
            "
            :size="14"
          />
        </span>
        <div class="min-w-0">
          <h3 class="m-0 truncate text-14px text-main font-700">
            {{ selectedNode ? widgetDef.label : '表单全局配置' }}
          </h3>
          <p class="m-0 mt-1 truncate text-12px text-secondary">
            {{
              selectedNode
                ? selectedNode.name
                  ? `标识：${selectedNode.name}`
                  : '展示 / 容器组件'
                : `共 ${allNodes.length} 个组件 · ${rules.length} 条联动`
            }}
          </p>
        </div>
      </div>

      <a-button
        v-if="selectedNode"
        class="shrink-0"
        type="text"
        title="切换到表单全局配置"
        @click="emits('select-node', null)"
      >
        表单配置
      </a-button>
    </header>

    <!-- 选中节点检查器 -->
    <template v-if="selectedNode">
      <div class="flex-none b-b-1-secondary px-12 py-8">
        <a-segmented v-model:value="activeTab" block :options="inspectorTabs" />
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto p-10">
        <NodePropsTab
          v-if="activeTab === 'props'"
          :node="selectedNode"
          :widget-def="widgetDef"
          :form-schema="formSchema"
          :node-issues="nodeIssues"
          :in-subform="inSubform"
          @update-node="
            (nodeId, updater, key) => emits('update-node', nodeId, updater, key)
          "
        />

        <LinkageRulesTab
          v-else
          :selected-node-id="selectedNode.id"
          :selected-node-name="selectedNode.name"
          :all-nodes="allNodes"
          :data-nodes="dataNodes"
          :rules="rules"
          @add-rule="emits('add-rule', $event)"
          @update-rule="
            (ruleId, updater, key) => emits('update-rule', ruleId, updater, key)
          "
          @remove-rule="emits('remove-rule', $event)"
        />
      </div>
    </template>

    <!-- 表单全局配置 & 全局联动规则 -->
    <template v-else>
      <div class="flex-none b-b-1-secondary px-12 py-8">
        <a-segmented v-model:value="globalTab" block :options="globalTabs" />
      </div>

      <GlobalConfigPanel
        v-if="globalTab === 'config'"
        :form-config="formConfig"
        :validation-issues="validationIssues"
        @select-node="emits('select-node', $event)"
        @open-rules="globalTab = 'rules'"
        @update-config="(patch, key) => emits('update-config', patch, key)"
        @apply-uniform-span="emits('apply-uniform-span', $event)"
      />

      <div v-else class="min-h-0 flex-1 overflow-y-auto p-10">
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
      </div>
    </template>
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
import LinkageRulesTab from './linkage-rules-tab.vue'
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

const activeTab = shallowRef<'props' | 'rules'>('props')
const globalTab = shallowRef<'config' | 'rules'>('config')

const inspectorTabs = computed(() => [
  { label: '属性', value: 'props' },
  {
    label: props.rules.length ? `联动 (${props.rules.length})` : '联动',
    value: 'rules',
  },
])

const globalTabs = computed(() => [
  { label: '全局配置', value: 'config' },
  {
    label: props.rules.length ? `联动 (${props.rules.length})` : '联动',
    value: 'rules',
  },
])

watch(
  () => props.selectedNode?.id,
  () => {
    activeTab.value = 'props'
  }
)

const widgetDef = computed(() =>
  getWidgetDefinition(props.selectedNode?.type ?? 'text')
)

const nodeIssues = computed(() =>
  props.selectedNode
    ? props.validationIssues.filter(
        (issue) => issue.nodeId === props.selectedNode?.id
      )
    : []
)
</script>
