<template>
  <div class="min-h-0 min-w-0 h-full w-full flex flex-col overflow-hidden">
    <!-- 顶部主模式切换：属性设置 / AI 生成 -->
    <div class="flex shrink-0 gap-4 border-0 b-b-1-secondary bg-container p-8">
      <button
        class="lc-mode-tab"
        :class="{ 'is-active': mode === 'settings' }"
        type="button"
        @click="mode = 'settings'"
      >
        <Icon name="i-lucide:sliders-horizontal" :size="13" />
        <span>配置面板</span>
      </button>
      <button
        class="lc-mode-tab"
        :class="{ 'is-active': mode === 'ai' }"
        type="button"
        @click="mode = 'ai'"
      >
        <Icon name="i-lucide:sparkles" :size="13" />
        <span>AI 生成</span>
      </button>
    </div>

    <template v-if="mode === 'settings'">
      <!-- 无选中：页面与应用设置 -->
      <template v-if="!nodes.length">
        <div class="shrink-0 border-0 b-b-1-secondary px-12 py-9">
          <div class="text-13px text-main font-600">应用与页面设置</div>
          <div class="mt-2 text-11px text-muted">
            点击画布任意组件即可编辑其属性、数据、事件与样式
          </div>
        </div>
        <div class="min-h-0 flex-1 w-full">
          <Scrollbar class="h-full">
            <div class="p-12">
              <PageSettingsPanel />
            </div>
          </Scrollbar>
        </div>
      </template>

      <!-- 多选：批量操作 + 批量样式 -->
      <template v-else-if="nodes.length > 1">
        <div class="shrink-0 border-0 b-b-1-secondary px-12 py-9">
          <div class="text-13px text-main font-600">
            已选中 {{ nodes.length }} 个组件
          </div>
          <div class="mt-8 flex flex-wrap gap-6">
            <a-button @click="designer.duplicateSelected()">
              <template #icon
                ><Icon name="i-lucide:copy" :size="14"
              /></template>
              复制
            </a-button>
            <a-button @click="designer.wrapInContainer(ids, 'Flex')">
              <template #icon><Icon name="i-lucide:box" :size="14" /></template>
              包裹
            </a-button>
            <a-button danger @click="designer.removeSelected()">
              <template #icon>
                <Icon name="i-lucide:trash-2" :size="14" />
              </template>
              删除
            </a-button>
          </div>
        </div>
        <div class="min-h-0 flex-1 w-full">
          <Scrollbar class="h-full">
            <div class="p-12">
              <StylePanel :nodes="nodes" />
            </div>
          </Scrollbar>
        </div>
      </template>

      <!-- 单选：节点重命名 + 属性/数据/事件/样式 -->
      <template v-else>
        <div class="shrink-0 border-0 b-b-1-secondary px-12 pt-9 pb-0">
          <div class="flex-y-center gap-8">
            <span
              class="size-26 inline-flex shrink-0 items-center justify-center rounded-6 primary-tinted"
            >
              <Icon :name="definition?.icon ?? 'i-lucide:box'" :size="14" />
            </span>
            <div class="min-w-0 flex-1">
              <a-input
                :value="node.name ?? ''"
                variant="borderless"
                class="!px-2 !font-600 !text-main"
                :placeholder="definition?.title ?? node.type"
                @change="onRename"
              />
            </div>
            <span
              class="shrink-0 rounded-4 bg-secondary px-5 py-1 text-10px text-muted font-mono"
            >
              {{ node.type }}
            </span>
          </div>

          <div class="mt-8 flex gap-2">
            <button
              v-for="item in tabs"
              :key="item.key"
              class="lc-sub-tab"
              :class="{ 'is-active': activeTab === item.key }"
              type="button"
              @click="activeTab = item.key"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        <div class="min-h-0 flex-1 w-full">
          <Scrollbar class="h-full">
            <div class="p-12">
              <!-- 属性 -->
              <template v-if="activeTab === 'props'">
                <div
                  v-if="definition?.tips?.length"
                  class="mb-12 grid gap-4 rounded-6 bg-warning/8 px-9 py-7"
                >
                  <span
                    v-for="tip in definition.tips"
                    :key="tip"
                    class="inline-flex-y-center gap-6 text-11px text-warning"
                  >
                    <Icon name="i-lucide:info" :size="12" class="shrink-0" />
                    <span>{{ tip }}</span>
                  </span>
                </div>

                <div
                  v-for="group in propGroups"
                  :key="group.name"
                  class="mb-14 grid gap-10"
                >
                  <div class="text-11px text-muted font-600">
                    {{ group.name }}
                  </div>
                  <FieldControl
                    v-for="field in group.fields"
                    :key="field.key"
                    :node="node"
                    :field="field"
                  />
                </div>

                <div
                  v-if="!definition?.props.length"
                  class="py-12 text-center text-xs text-muted"
                >
                  该组件无独立属性，请在「样式」面板调整布局与外观
                </div>
              </template>

              <!-- 数据与条件 -->
              <template v-else-if="activeTab === 'data'">
                <div class="grid gap-12">
                  <!-- Marsview 风格三模式数据绑定快捷配置 -->
                  <section
                    v-if="primaryDataProp"
                    class="grid gap-8 rounded-8 b-1-secondary bg-secondary/45 p-10"
                  >
                    <div class="flex-between-center">
                      <span class="text-xs text-main font-600">
                        数据源绑定 ({{ primaryDataProp }})
                      </span>
                      <a-segmented
                        size="small"
                        :value="dataBindMode"
                        :options="[
                          { label: '静态', value: 'static' },
                          { label: '接口', value: 'api' },
                          { label: '变量', value: 'variable' },
                        ]"
                        @change="onDataBindModeChange(String($event))"
                      />
                    </div>
                    <template v-if="dataBindMode === 'api'">
                      <a-select
                        :value="boundQueryId"
                        class="w-full"
                        placeholder="选择已配置的接口查询"
                        :options="queryBindOptions"
                        allow-clear
                        @change="bindDataToQuery($event)"
                      />
                      <div class="text-10px text-muted">
                        将自动绑定表达式
                        <code class="text-primary"
                          >queries.&lt;id&gt;.data</code
                        >
                      </div>
                    </template>
                    <template v-else-if="dataBindMode === 'variable'">
                      <a-select
                        :value="boundVariableName"
                        class="w-full"
                        placeholder="选择页面/应用变量"
                        :options="variableBindOptions"
                        allow-clear
                        @change="bindDataToVariable($event)"
                      />
                      <div class="text-10px text-muted">
                        将自动绑定表达式
                        <code class="text-primary">variables.&lt;name&gt;</code>
                      </div>
                    </template>
                    <div v-else class="text-11px text-muted">
                      当前使用组件属性中的静态 JSON 数据
                    </div>
                  </section>

                  <label class="grid gap-4">
                    <span
                      class="inline-flex-y-center gap-4 text-xs text-secondary"
                    >
                      显示条件表达式
                      <a-tooltip
                        title="表达式求值为真时显示，例如 user.role === 'admin'"
                      >
                        <Icon
                          name="i-lucide:help-circle"
                          :size="12"
                          class="text-muted"
                        />
                      </a-tooltip>
                    </span>
                    <a-input
                      :value="node.condition?.visible ?? ''"
                      placeholder="留空表示始终显示"
                      @change="updateCondition('visible', $event)"
                    />
                    <span v-if="visibleError" class="text-11px text-error">
                      {{ visibleError }}
                    </span>
                  </label>

                  <label class="grid gap-4">
                    <span class="text-xs text-secondary">禁用条件表达式</span>
                    <a-input
                      :value="node.condition?.disabled ?? ''"
                      placeholder="留空表示始终可用"
                      @change="updateCondition('disabled', $event)"
                    />
                    <span v-if="disabledError" class="text-11px text-error">
                      {{ disabledError }}
                    </span>
                  </label>

                  <div class="grid gap-6 border-0 b-t-1-secondary pt-10">
                    <div class="text-xs text-main font-600">已绑定动态属性</div>
                    <div v-if="bindingEntries.length" class="grid gap-6">
                      <div
                        v-for="[key, expression] in bindingEntries"
                        :key="key"
                        class="rounded-6 b-1-secondary bg-secondary p-8"
                      >
                        <div class="flex-between-center">
                          <span class="text-11px text-main font-mono font-600">
                            {{ key }}
                          </span>
                          <button
                            class="toolbar-icon-button-sm"
                            type="button"
                            title="解除绑定"
                            @click="
                              designer.setBinding(node.id, key, undefined)
                            "
                          >
                            <Icon name="i-lucide:x" :size="12" />
                          </button>
                        </div>
                        <a-input
                          :value="expression"
                          class="mt-6 font-mono text-12px"
                          @change="
                            designer.setBinding(
                              node.id,
                              key,
                              ($event.target as HTMLInputElement).value
                            )
                          "
                        />
                      </div>
                    </div>
                    <div v-else class="text-11px text-muted">
                      暂无绑定，可在「属性」面板点击 fx 图标为任意属性绑定表达式
                    </div>
                  </div>
                </div>
              </template>

              <!-- 事件 -->
              <EventsPanel v-else-if="activeTab === 'events'" :node="node" />

              <!-- 样式 -->
              <StylePanel v-else :nodes="nodes" />
            </div>
          </Scrollbar>
        </div>
      </template>
    </template>

    <AiGeneratePanel v-show="mode === 'ai'" />
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'

import {
  validateExpression,
  componentRegistry,
  registryVersion,
} from '../../core'
import type { FlatNodeRecord, PropField } from '../../core'
import { useDesignerContext } from '../../hooks'
import AiGeneratePanel from './ai-generate-panel.vue'
import EventsPanel from './events-panel.vue'
import FieldControl from './field-control.vue'
import PageSettingsPanel from './page-settings-panel.vue'
import StylePanel from './style-panel.vue'

type InspectorTab = 'props' | 'data' | 'events' | 'style'

const mode = defineModel<'settings' | 'ai'>('mode', { default: 'settings' })
const designer = useDesignerContext()
const activeTab = shallowRef<InspectorTab>('props')
const visibleError = shallowRef('')
const disabledError = shallowRef('')

const tabs: { key: InspectorTab; label: string }[] = [
  { key: 'props', label: '属性' },
  { key: 'data', label: '数据' },
  { key: 'events', label: '事件' },
  { key: 'style', label: '样式' },
]

const nodes = computed(() => designer.selectedNodes.value)
const ids = computed(() => nodes.value.map((n) => n.id))
const node = computed<FlatNodeRecord>(() => nodes.value[nodes.value.length - 1])

const definition = computed(() => {
  registryVersion.value
  return node.value
    ? componentRegistry.getDefinition(node.value.type)
    : undefined
})

const propGroups = computed(() => {
  const groups = new Map<string, PropField[]>()
  for (const field of definition.value?.props ?? []) {
    const groupName = field.group ?? '基础属性'
    const list = groups.get(groupName) ?? []
    list.push(field)
    groups.set(groupName, list)
  }
  return [...groups.entries()].map(([name, fields]) => ({ name, fields }))
})

const bindingEntries = computed(() =>
  Object.entries(node.value?.bindings ?? {}).filter(
    (entry): entry is [string, string] => Boolean(entry[1])
  )
)

const DATA_PROP_BY_TYPE: Record<string, string> = {
  Table: 'dataSource',
  LineChart: 'data',
  BarChart: 'data',
  AreaChart: 'data',
  PieChart: 'data',
  RadarChart: 'data',
  List: 'items',
  Descriptions: 'items',
  Select: 'options',
}

const primaryDataProp = computed(() =>
  node.value ? DATA_PROP_BY_TYPE[node.value.type] : undefined
)

const currentDataExpr = computed(() =>
  primaryDataProp.value
    ? (node.value?.bindings?.[primaryDataProp.value] ?? '')
    : ''
)

const dataBindMode = computed<'static' | 'api' | 'variable'>(() => {
  const expr = currentDataExpr.value.trim()
  if (expr.startsWith('queries.')) return 'api'
  if (expr.startsWith('variables.')) return 'variable'
  return 'static'
})

const boundQueryId = computed(() => {
  const match = currentDataExpr.value.match(
    /^queries\.([A-Za-z_$][A-Za-z0-9_$]*)\.data$/
  )
  return match?.[1]
})

const boundVariableName = computed(() => {
  const match = currentDataExpr.value.match(
    /^variables\.([A-Za-z_$][A-Za-z0-9_$]*)$/
  )
  return match?.[1]
})

const queryBindOptions = computed(() =>
  designer.queries.value.map((q) => ({
    label: `${q.name} (queries.${q.id}.data)`,
    value: q.id,
  }))
)

const variableBindOptions = computed(() =>
  designer.variables.value.map((v) => ({
    label: `${v.name} (variables.${v.name})`,
    value: v.name,
  }))
)

function onDataBindModeChange(nextMode: string) {
  const key = primaryDataProp.value
  if (!key || !node.value) return
  if (nextMode === 'static') {
    designer.setBinding(node.value.id, key, undefined)
  } else if (nextMode === 'api') {
    const first = designer.queries.value[0]?.id
    if (first) designer.setBinding(node.value.id, key, `queries.${first}.data`)
  } else if (nextMode === 'variable') {
    const first = designer.variables.value[0]?.name
    if (first) designer.setBinding(node.value.id, key, `variables.${first}`)
  }
}

function bindDataToQuery(queryId: unknown) {
  const key = primaryDataProp.value
  if (!key || !node.value) return
  designer.setBinding(
    node.value.id,
    key,
    queryId ? `queries.${String(queryId)}.data` : undefined
  )
}

function bindDataToVariable(varName: unknown) {
  const key = primaryDataProp.value
  if (!key || !node.value) return
  designer.setBinding(
    node.value.id,
    key,
    varName ? `variables.${String(varName)}` : undefined
  )
}

function onRename(event: Event) {
  const value = (event.target as HTMLInputElement).value
  designer.renameNode(node.value.id, value)
}

function updateCondition(key: 'visible' | 'disabled', event: Event) {
  const expression = (event.target as HTMLInputElement).value.trim()
  if (expression) {
    const result = validateExpression(expression)
    if (key === 'visible') {
      visibleError.value = result.valid ? '' : (result.error ?? '表达式无效')
    } else {
      disabledError.value = result.valid ? '' : (result.error ?? '表达式无效')
    }
    if (!result.valid) return
  } else if (key === 'visible') {
    visibleError.value = ''
  } else {
    disabledError.value = ''
  }
  designer.updateNode(
    node.value.id,
    { condition: { [key]: expression || undefined } },
    { label: '修改条件表达式', mergeKey: `cond:${key}:${node.value.id}` }
  )
}
</script>

<style scoped lang="less">
.lc-mode-tab {
  display: inline-flex;
  flex: 1;
  gap: 5px;
  align-items: center;
  justify-content: center;
  height: 34px;
  font-size: 13px;
  font-weight: 500;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px;
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    color: rgb(var(--w-text-main));
    background: rgb(var(--w-bg-hover));
  }

  &.is-active {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 8%);
    border-color: rgb(var(--w-color-primary) / 22%);
  }
}

.lc-sub-tab {
  flex: 1;
  padding: 8px 4px;
  font-size: 13px;
  font-weight: 500;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-bottom: 2px solid transparent;
  transition: color 140ms ease;

  &:hover {
    color: rgb(var(--w-text-main));
  }

  &.is-active {
    color: rgb(var(--w-color-primary));
    border-bottom-color: rgb(var(--w-color-primary));
  }
}
</style>
