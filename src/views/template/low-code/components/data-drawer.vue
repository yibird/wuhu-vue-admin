<template>
  <a-drawer
    :open="open"
    title="数据与逻辑编排"
    :size="700"
    :styles="{ body: { padding: 0 } }"
    @close="emits('close')"
  >
    <div class="grid h-full grid-rows-[auto_minmax(0,1fr)]">
      <div class="flex gap-4 border-0 b-b-1-secondary px-14 py-10">
        <button
          v-for="item in tabs"
          :key="item.key"
          class="lc-data-tab"
          :class="{ 'is-active': activeTab === item.key }"
          type="button"
          @click="activeTab = item.key"
        >
          {{ item.label }}
          <span class="lc-data-tab__count">{{ countOf(item.key) }}</span>
        </button>
      </div>

      <div class="min-h-0 h-full w-full overflow-x-hidden overflow-y-auto">
        <div class="grid gap-10 p-14">
          <!-- 变量 -->
          <template v-if="activeTab === 'variables'">
            <div
              v-for="(variable, index) in designer.variables.value"
              :key="variable.id"
              class="lc-data-card"
            >
              <div class="flex-y-center gap-6">
                <a-input
                  :value="variable.name"
                  class="flex-1"
                  placeholder="变量名"
                  @change="
                    patchVariable(index, {
                      name: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
                <a-select
                  :value="variable.type"
                  class="w-92px"
                  :options="variableTypeOptions"
                  @change="
                    patchVariable(index, {
                      type: String($event) as VariableSchema['type'],
                    })
                  "
                />
                <a-select
                  :value="variable.scope"
                  class="w-86px"
                  :options="[
                    { label: '应用级', value: 'app' },
                    { label: '页面级', value: 'page' },
                  ]"
                  @change="
                    patchVariable(index, {
                      scope: String($event) as VariableSchema['scope'],
                    })
                  "
                />
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  @click="removeVariable(index)"
                >
                  <Icon name="i-lucide:trash-2" :size="13" />
                </button>
              </div>
              <JsonFieldEditor
                :model-value="variable.initial"
                :rows="2"
                @update:model-value="
                  patchVariable(index, { initial: $event as ValueSchema })
                "
              />
            </div>
            <a-button type="dashed" block @click="addVariable">
              <template #icon
                ><Icon name="i-lucide:plus" :size="13"
              /></template>
              新增变量
            </a-button>
          </template>

          <!-- 数据源 -->
          <template v-else-if="activeTab === 'dataSources'">
            <div
              v-for="(source, index) in designer.dataSources.value"
              :key="source.id"
              class="lc-data-card"
            >
              <div class="flex-y-center gap-6">
                <a-input
                  :value="source.name"
                  class="flex-1"
                  placeholder="数据源名称"
                  @change="
                    patchDataSource(index, {
                      name: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
                <a-select
                  :value="source.type"
                  class="w-104px"
                  :options="[
                    { label: '静态数据', value: 'static' },
                    { label: 'REST API', value: 'rest' },
                  ]"
                  @change="
                    patchDataSource(index, {
                      type: String($event) as DataSourceSchema['type'],
                    })
                  "
                />
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  @click="removeDataSource(index)"
                >
                  <Icon name="i-lucide:trash-2" :size="13" />
                </button>
              </div>

              <div v-if="source.type === 'rest'" class="flex-y-center gap-6">
                <a-select
                  :value="source.config.method ?? 'GET'"
                  class="w-88px"
                  :options="methodOptions"
                  @change="
                    patchDataSourceConfig(index, {
                      method: String(
                        $event
                      ) as DataSourceSchema['config']['method'],
                    })
                  "
                />
                <a-input
                  :value="source.config.url ?? ''"
                  class="flex-1"
                  placeholder="https://api.example.com/users"
                  @change="
                    patchDataSourceConfig(index, {
                      url: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
              </div>

              <JsonFieldEditor
                v-else
                :model-value="source.config.value"
                :rows="3"
                @update:model-value="
                  patchDataSourceConfig(index, { value: $event as ValueSchema })
                "
              />
            </div>
            <a-button type="dashed" block @click="addDataSource">
              <template #icon
                ><Icon name="i-lucide:plus" :size="13"
              /></template>
              新增数据源
            </a-button>
          </template>

          <!-- 查询 -->
          <template v-else-if="activeTab === 'queries'">
            <div
              v-for="(query, index) in designer.queries.value"
              :key="query.id"
              class="lc-data-card"
            >
              <div class="flex-y-center gap-6">
                <a-input
                  :value="query.name"
                  class="flex-1"
                  placeholder="查询名称"
                  @change="
                    patchQuery(index, {
                      name: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
                <a-select
                  :value="query.dataSourceId"
                  class="w-150px"
                  :options="dataSourceOptions"
                  placeholder="选择数据源"
                  @change="patchQuery(index, { dataSourceId: String($event) })"
                />
                <a-button
                  :loading="designer.runtime.queries[query.id]?.loading"
                  @click="testQuery(query.id)"
                >
                  运行
                </a-button>
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  @click="removeQuery(index)"
                >
                  <Icon name="i-lucide:trash-2" :size="13" />
                </button>
              </div>

              <div class="flex-y-center gap-6">
                <a-select
                  :value="query.trigger ?? 'manual'"
                  class="w-110px"
                  :options="[
                    { label: '手动触发', value: 'manual' },
                    { label: '页面加载', value: 'pageLoad' },
                  ]"
                  @change="
                    patchQuery(index, {
                      trigger: String($event) as QuerySchema['trigger'],
                    })
                  "
                />
                <a-input-number
                  :value="query.interval"
                  class="w-120px"
                  :min="1000"
                  :step="1000"
                  placeholder="轮询 ms"
                  @change="
                    patchQuery(index, {
                      interval: $event === null ? undefined : Number($event),
                    })
                  "
                />
                <span class="text-11px text-muted font-mono">
                  queries.{{ query.id }}
                </span>
              </div>

              <label class="grid gap-4">
                <span class="text-11px text-secondary">参数 JSON</span>
                <JsonFieldEditor
                  :model-value="query.params"
                  :rows="2"
                  @update:model-value="
                    patchQuery(index, {
                      params: $event as QuerySchema['params'],
                    })
                  "
                />
              </label>

              <label class="grid gap-4">
                <span class="text-11px text-secondary">
                  结果转换表达式（用 _ 表示原始数据）
                </span>
                <a-input
                  :value="query.transform ?? ''"
                  class="font-mono text-11px"
                  placeholder="例如 _.filter(item => item.status === '启用')"
                  @change="
                    patchQuery(index, {
                      transform:
                        ($event.target as HTMLInputElement).value || undefined,
                    })
                  "
                />
              </label>
            </div>
            <a-button type="dashed" block @click="addQuery">
              <template #icon
                ><Icon name="i-lucide:plus" :size="13"
              /></template>
              新增查询
            </a-button>
          </template>

          <!-- 动作 -->
          <template v-else-if="activeTab === 'actions'">
            <div
              v-for="(action, index) in designer.actions.value"
              :key="action.id"
              class="lc-data-card"
            >
              <div class="flex-y-center gap-6">
                <a-input
                  :value="action.name ?? ''"
                  class="flex-1"
                  placeholder="动作名称"
                  @change="
                    patchAction(index, {
                      name: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
                <a-select
                  :value="action.type"
                  class="w-136px"
                  :options="actionTypeOptions"
                  @change="changeActionType(index, String($event))"
                />
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  @click="removeAction(index)"
                >
                  <Icon name="i-lucide:trash-2" :size="13" />
                </button>
              </div>
              <div
                v-if="paramsOf(action.type).length"
                class="grid gap-8 border-0 b-t-1-secondary pt-8"
              >
                <ActionValueControl
                  v-for="param in paramsOf(action.type)"
                  :key="param.key"
                  :field="param"
                  :value="action.params?.[param.key]"
                  @update:value="patchActionParam(index, param.key, $event)"
                />
              </div>
              <div class="text-10px text-muted font-mono">
                id: {{ action.id }}
              </div>
            </div>
            <a-button type="dashed" block @click="addAction">
              <template #icon
                ><Icon name="i-lucide:plus" :size="13"
              /></template>
              新增动作
            </a-button>
          </template>

          <!-- 工作流 -->
          <template v-else-if="activeTab === 'workflows'">
            <div
              v-for="(workflow, index) in designer.workflows.value"
              :key="workflow.id"
              class="lc-data-card"
            >
              <div class="flex-y-center gap-6">
                <a-input
                  :value="workflow.name"
                  class="flex-1"
                  placeholder="工作流名称"
                  @change="
                    patchWorkflow(index, {
                      name: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
                <a-select
                  :value="workflow.trigger?.type ?? 'manual'"
                  class="w-116px"
                  :options="triggerOptions"
                  @change="
                    patchWorkflow(index, {
                      trigger: {
                        type: String($event) as 'manual',
                        config: workflow.trigger?.config,
                      },
                    })
                  "
                />
                <a-button @click="testWorkflow(workflow.id)"> 试运行 </a-button>
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  @click="removeWorkflow(index)"
                >
                  <Icon name="i-lucide:trash-2" :size="13" />
                </button>
              </div>
              <div class="text-11px text-muted">
                id: {{ workflow.id }} · 步骤支持 action / condition / parallel /
                loop
              </div>
              <JsonFieldEditor
                :model-value="workflow.steps"
                :rows="5"
                @update:model-value="
                  Array.isArray($event) &&
                  patchWorkflow(index, {
                    steps: $event as WorkflowSchema['steps'],
                  })
                "
              />
            </div>
            <a-button type="dashed" block @click="addWorkflow">
              <template #icon
                ><Icon name="i-lucide:plus" :size="13"
              /></template>
              新增工作流
            </a-button>
          </template>

          <!-- 权限 -->
          <template v-else>
            <div class="text-xs text-secondary">
              RBAC 权限模型：User → Role → Resource + Actions。页面访问权限与
              PageSchema 解耦。
            </div>
            <div
              v-for="(role, index) in designer.permissions.value.roles"
              :key="role.id"
              class="lc-data-card"
            >
              <div class="flex-y-center gap-6">
                <a-input
                  :value="role.id"
                  class="w-130px"
                  placeholder="角色 ID"
                  @change="
                    patchRole(index, {
                      id: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
                <a-input
                  :value="role.name"
                  class="flex-1"
                  placeholder="角色名称"
                  @change="
                    patchRole(index, {
                      name: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  @click="removeRole(index)"
                >
                  <Icon name="i-lucide:trash-2" :size="13" />
                </button>
              </div>
              <JsonFieldEditor
                :model-value="role.permissions"
                :rows="2"
                @update:model-value="
                  Array.isArray($event) &&
                  patchRole(index, {
                    permissions: $event as PermissionRoleSchema['permissions'],
                  })
                "
              />
            </div>
            <a-button type="dashed" block @click="addRole">
              <template #icon
                ><Icon name="i-lucide:plus" :size="13"
              /></template>
              新增角色
            </a-button>

            <div class="mt-6 text-xs text-main font-600">
              页面访问权限（pageId → 允许角色 ID 数组）
            </div>
            <JsonFieldEditor
              :model-value="designer.permissions.value.pages ?? {}"
              :rows="3"
              @update:model-value="updatePagePermissions"
            />
          </template>
        </div>
      </div>
    </div>
  </a-drawer>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components/icon'
import { actionRegistry } from '../core/runtime'
import { createNodeId } from '../core/schema'
import { useDesignerContext } from '../hooks'
import ActionValueControl from './inspector/action-value-control.vue'
import JsonFieldEditor from './inspector/json-field-editor.vue'
import type {
  ActionSchema,
  DataSourceSchema,
  PermissionRoleSchema,
  QuerySchema,
  ValueSchema,
  VariableSchema,
  WorkflowSchema,
} from '../core/schema/types'

type DataTab =
  | 'variables'
  | 'dataSources'
  | 'queries'
  | 'actions'
  | 'workflows'
  | 'permissions'

defineProps<{ open: boolean }>()
const emits = defineEmits<{ close: [] }>()

const designer = useDesignerContext()
const activeTab = shallowRef<DataTab>('variables')

const tabs: { key: DataTab; label: string }[] = [
  { key: 'variables', label: '变量' },
  { key: 'dataSources', label: '数据源' },
  { key: 'queries', label: '查询' },
  { key: 'actions', label: '动作' },
  { key: 'workflows', label: '工作流' },
  { key: 'permissions', label: '权限' },
]

const variableTypeOptions = [
  { label: '文本', value: 'string' },
  { label: '数字', value: 'number' },
  { label: '布尔', value: 'boolean' },
  { label: 'JSON', value: 'json' },
]

const methodOptions = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map(
  (value) => ({ label: value, value })
)

const triggerOptions = [
  { label: '手动', value: 'manual' },
  { label: '页面事件', value: 'componentEvent' },
  { label: '页面加载', value: 'pageLoad' },
  { label: '定时', value: 'schedule' },
  { label: 'Webhook', value: 'webhook' },
]

const actionTypeOptions = computed(() =>
  actionRegistry.list().map((item) => ({ label: item.label, value: item.type }))
)

const dataSourceOptions = computed(() =>
  designer.dataSources.value.map((s) => ({ label: s.name, value: s.id }))
)

function countOf(key: DataTab) {
  switch (key) {
    case 'variables':
      return designer.variables.value.length
    case 'dataSources':
      return designer.dataSources.value.length
    case 'queries':
      return designer.queries.value.length
    case 'actions':
      return designer.actions.value.length
    case 'workflows':
      return designer.workflows.value.length
    default:
      return designer.permissions.value.roles.length
  }
}

function paramsOf(type: string) {
  return actionRegistry.get(type)?.params ?? []
}

// ---------------- 变量 ----------------

function patchVariable(index: number, patch: Partial<VariableSchema>) {
  const next = designer.variables.value.map((item, i) =>
    i === index ? { ...item, ...patch } : item
  )
  designer.updateVariables(next, '修改变量', `var:${index}`)
}

function addVariable() {
  designer.updateVariables(
    [
      ...designer.variables.value,
      {
        id: createNodeId('var'),
        name: `var${designer.variables.value.length + 1}`,
        type: 'string',
        scope: 'page',
        initial: { type: 'value', value: '' },
      },
    ],
    '新增变量'
  )
}

function removeVariable(index: number) {
  designer.updateVariables(
    designer.variables.value.filter((_, i) => i !== index),
    '删除变量'
  )
}

// ---------------- 数据源 ----------------

function patchDataSource(index: number, patch: Partial<DataSourceSchema>) {
  const next = designer.dataSources.value.map((item, i) =>
    i === index ? { ...item, ...patch } : item
  )
  designer.updateDataSources(next, '修改数据源', `ds:${index}`)
}

function patchDataSourceConfig(
  index: number,
  configPatch: Partial<DataSourceSchema['config']>
) {
  const next = designer.dataSources.value.map((item, i) =>
    i === index ? { ...item, config: { ...item.config, ...configPatch } } : item
  )
  designer.updateDataSources(next, '修改数据源配置', `ds-cfg:${index}`)
}

function addDataSource() {
  designer.updateDataSources(
    [
      ...designer.dataSources.value,
      {
        id: createNodeId('ds'),
        name: `数据源 ${designer.dataSources.value.length + 1}`,
        type: 'static',
        config: { value: { type: 'value', value: [] } },
      },
    ],
    '新增数据源'
  )
}

function removeDataSource(index: number) {
  designer.updateDataSources(
    designer.dataSources.value.filter((_, i) => i !== index),
    '删除数据源'
  )
}

// ---------------- 查询 ----------------

function patchQuery(index: number, patch: Partial<QuerySchema>) {
  const next = designer.queries.value.map((item, i) =>
    i === index ? { ...item, ...patch } : item
  )
  designer.updateQueries(next, '修改查询', `query:${index}`)
}

function addQuery() {
  designer.updateQueries(
    [
      ...designer.queries.value,
      {
        id: `query_${designer.queries.value.length + 1}`,
        name: `查询 ${designer.queries.value.length + 1}`,
        dataSourceId: designer.dataSources.value[0]?.id ?? '',
        trigger: 'manual',
      },
    ],
    '新增查询'
  )
}

function removeQuery(index: number) {
  designer.updateQueries(
    designer.queries.value.filter((_, i) => i !== index),
    '删除查询'
  )
}

async function testQuery(queryId: string) {
  await designer.runtime.runQuery(queryId)
  const state = designer.runtime.queries[queryId]
  if (state?.error) {
    message.error(`查询失败：${state.error}`)
  } else {
    message.success(`查询 ${queryId} 执行成功`)
  }
}

// ---------------- 动作 ----------------

function patchAction(index: number, patch: Partial<ActionSchema>) {
  const next = designer.actions.value.map((item, i) =>
    i === index ? { ...item, ...patch } : item
  )
  designer.updateActions(next, '修改动作', `act:${index}`)
}

function changeActionType(index: number, type: string) {
  const params: Record<string, ValueSchema> = {}
  for (const param of paramsOf(type)) {
    params[param.key] = { type: 'value', value: param.defaultValue ?? '' }
  }
  patchAction(index, { type, params })
}

function patchActionParam(index: number, key: string, value: ValueSchema) {
  const next = designer.actions.value.map((item, i) =>
    i === index ? { ...item, params: { ...item.params, [key]: value } } : item
  )
  designer.updateActions(next, '修改动作参数', `act-param:${index}:${key}`)
}

function addAction() {
  const type = actionRegistry.list()[0]?.type ?? 'showMessage'
  designer.updateActions(
    [
      ...designer.actions.value,
      {
        id: createNodeId('action'),
        name: `动作 ${designer.actions.value.length + 1}`,
        type,
        params: {},
      },
    ],
    '新增动作'
  )
}

function removeAction(index: number) {
  designer.updateActions(
    designer.actions.value.filter((_, i) => i !== index),
    '删除动作'
  )
}

// ---------------- 工作流 ----------------

function patchWorkflow(index: number, patch: Partial<WorkflowSchema>) {
  const next = designer.workflows.value.map((item, i) =>
    i === index ? { ...item, ...patch } : item
  )
  designer.updateWorkflows(next, '修改工作流', `wf:${index}`)
}

function addWorkflow() {
  designer.updateWorkflows(
    [
      ...designer.workflows.value,
      {
        id: createNodeId('wf'),
        name: `工作流 ${designer.workflows.value.length + 1}`,
        trigger: { type: 'manual' },
        steps: [],
      },
    ],
    '新增工作流'
  )
}

function removeWorkflow(index: number) {
  designer.updateWorkflows(
    designer.workflows.value.filter((_, i) => i !== index),
    '删除工作流'
  )
}

async function testWorkflow(workflowId: string) {
  const res = await designer.runtime.runWorkflow(workflowId)
  if (res.status === 'success') {
    message.success(`工作流执行成功（共 ${res.logs.length} 步）`)
  } else {
    message.error('工作流执行失败，请检查步骤配置')
  }
}

// ---------------- 权限 ----------------

function patchRole(index: number, patch: Partial<PermissionRoleSchema>) {
  const current = designer.permissions.value
  const roles = current.roles.map((r, i) =>
    i === index ? { ...r, ...patch } : r
  )
  designer.updatePermissions({ ...current, roles }, '修改角色', `role:${index}`)
}

function addRole() {
  const current = designer.permissions.value
  designer.updatePermissions(
    {
      ...current,
      roles: [
        ...current.roles,
        {
          id: `role${current.roles.length + 1}`,
          name: `角色 ${current.roles.length + 1}`,
          permissions: [],
        },
      ],
    },
    '新增角色'
  )
}

function removeRole(index: number) {
  const current = designer.permissions.value
  designer.updatePermissions(
    { ...current, roles: current.roles.filter((_, i) => i !== index) },
    '删除角色'
  )
}

function updatePagePermissions(value: unknown) {
  const current = designer.permissions.value
  designer.updatePermissions(
    { ...current, pages: (value ?? {}) as Record<string, string[]> },
    '修改页面权限',
    'page-perm'
  )
}
</script>

<style scoped lang="less">
.lc-data-tab {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 500;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;

  &:hover {
    color: rgb(var(--w-color-primary));
  }

  &.is-active {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 8%);
  }

  &__count {
    font-size: 10px;
    color: rgb(var(--w-text-muted));
  }
}

.lc-data-card {
  display: grid;
  gap: 8px;
  padding: 10px;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 8px;
}
</style>
