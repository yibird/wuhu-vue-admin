<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden">
    <div
      class="shrink-0 flex-between-center border-0 b-b-1-secondary px-10 py-8"
    >
      <span class="text-12px text-main font-600">
        接口与查询 ({{ designer.queries.value.length }})
      </span>
      <a-button size="small" type="primary" @click="openEditor()">
        <template #icon><Icon name="i-lucide:plus" :size="12" /></template>
        新建接口
      </a-button>
    </div>

    <div class="min-h-0 flex-1 w-full overflow-hidden">
      <Scrollbar class="h-full" :classes="{ wrap: 'overflow-x-hidden!' }">
        <div class="flex flex-col gap-8 p-10 w-full min-w-0 box-border">
          <div
            v-for="query in designer.queries.value"
            :key="query.id"
            class="min-w-0 w-full box-border overflow-hidden rounded-8 b-1-secondary bg-container p-10 transition-colors hover:border-primary/45"
          >
            <div class="flex-between-center gap-6">
              <div class="flex-y-center min-w-0 gap-6">
                <span
                  class="shrink-0 rounded-4 px-5 py-1 text-10px font-600 font-mono"
                  :class="methodBadgeClass(query)"
                >
                  {{ methodLabel(query) }}
                </span>
                <span class="truncate text-12px text-main font-600">
                  {{ query.name }}
                </span>
              </div>
              <div class="flex-y-center shrink-0 gap-2">
                <a-tooltip title="运行测试">
                  <button
                    class="toolbar-icon-button-sm"
                    type="button"
                    @click="testQuery(query.id)"
                  >
                    <Icon
                      :name="
                        designer.runtime.queries[query.id]?.loading
                          ? 'i-lucide:loader-circle'
                          : 'i-lucide:play'
                      "
                      :size="12"
                      :class="{
                        'animate-spin text-primary':
                          designer.runtime.queries[query.id]?.loading,
                      }"
                    />
                  </button>
                </a-tooltip>
                <a-tooltip title="编辑接口">
                  <button
                    class="toolbar-icon-button-sm"
                    type="button"
                    @click="openEditor(query.id)"
                  >
                    <Icon name="i-lucide:pencil" :size="12" />
                  </button>
                </a-tooltip>
                <a-tooltip title="删除">
                  <button
                    class="toolbar-icon-button-sm"
                    type="button"
                    @click="removeQuery(query.id)"
                  >
                    <Icon name="i-lucide:trash-2" :size="12" />
                  </button>
                </a-tooltip>
              </div>
            </div>

            <div class="mt-4 truncate text-11px text-muted font-mono">
              {{ endpointPreview(query) }}
            </div>

            <div class="mt-6 flex-between-center gap-6 text-10px text-muted">
              <span class="min-w-0 flex-1 truncate font-mono">
                queries.{{ query.id }}.data
              </span>
              <span
                v-if="query.trigger === 'pageLoad'"
                class="shrink-0 rounded-4 bg-success/10 px-5 py-0.5 text-success"
              >
                自动加载
              </span>
            </div>

            <div
              v-if="designer.runtime.queries[query.id]?.error"
              class="mt-6 break-all rounded-5 bg-error/8 px-7 py-4 text-11px text-error"
            >
              {{ designer.runtime.queries[query.id]?.error }}
            </div>
            <pre
              v-else-if="previewQueryId === query.id"
              class="mt-6 max-h-130px w-full max-w-full overflow-auto rounded-5 bg-secondary p-6 text-10px text-secondary font-mono m-0 box-border"
              >{{
                formatPreview(designer.runtime.queries[query.id]?.data)
              }}</pre>
          </div>

          <div
            v-if="!designer.queries.value.length"
            class="py-24 text-center text-xs text-muted"
          >
            暂无接口配置，点击右上角「新建接口」
          </div>
        </div>
      </Scrollbar>
    </div>

    <!-- 新建/编辑接口弹窗 -->
    <a-modal
      v-model:open="editorOpen"
      :title="editingId ? '编辑接口查询' : '新建接口查询'"
      :width="560"
      ok-text="保存接口"
      cancel-text="取消"
      @ok="saveApi"
    >
      <div class="grid gap-10 py-6">
        <div class="grid grid-cols-2 gap-10">
          <label class="grid gap-4">
            <span class="text-xs text-secondary">接口 ID（表达式引用名）</span>
            <a-input
              v-model:value="form.id"
              :disabled="Boolean(editingId)"
              placeholder="如 userList"
            />
          </label>
          <label class="grid gap-4">
            <span class="text-xs text-secondary">接口名称</span>
            <a-input v-model:value="form.name" placeholder="用户列表查询" />
          </label>
        </div>

        <div class="grid grid-cols-[120px_1fr] gap-8">
          <label class="grid gap-4">
            <span class="text-xs text-secondary">请求方式</span>
            <a-select
              v-model:value="form.method"
              :options="[
                { label: 'GET', value: 'GET' },
                { label: 'POST', value: 'POST' },
                { label: 'PUT', value: 'PUT' },
                { label: 'PATCH', value: 'PATCH' },
                { label: 'DELETE', value: 'DELETE' },
              ]"
            />
          </label>
          <label class="grid gap-4">
            <span class="text-xs text-secondary">请求地址 (URL)</span>
            <a-input
              v-model:value="form.url"
              placeholder="https://api.example.com/v1/items"
            />
          </label>
        </div>

        <div class="grid grid-cols-2 gap-10">
          <label class="grid gap-4">
            <span class="text-xs text-secondary">结果路径提取 (dataPath)</span>
            <a-input
              v-model:value="form.dataPath"
              placeholder="可选，如 data.list"
            />
          </label>
          <label class="grid gap-4">
            <span class="text-xs text-secondary">触发方式</span>
            <a-select
              v-model:value="form.trigger"
              :options="[
                { label: '页面加载自动触发', value: 'pageLoad' },
                { label: '手动 / 事件流触发', value: 'manual' },
              ]"
            />
          </label>
        </div>

        <div class="flex-between-center rounded-6 bg-secondary px-10 py-7">
          <span class="text-xs text-main font-500">
            开启 Mock 模式（本地离线联调直接返回 Mock 数据）
          </span>
          <a-switch v-model:checked="form.useMock" />
        </div>

        <label v-if="form.useMock" class="grid gap-4">
          <span class="text-xs text-secondary">Mock 响应数据 (JSON)</span>
          <a-textarea
            v-model:value="form.mockJson"
            :rows="5"
            class="font-mono text-12px"
            placeholder='[{"id":"1","name":"示例记录"}]'
          />
        </label>

        <label class="grid gap-4">
          <span class="text-xs text-secondary"
            >结果转换表达式（可选，`_` 代表原始结果）</span
          >
          <a-input
            v-model:value="form.transform"
            class="font-mono text-12px"
            placeholder="例如 _.slice(0, 20)"
          />
        </label>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import { reactive, shallowRef } from 'vue'
import { Icon } from '@/components'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'

import { createNodeId } from '../../core'
import type { DataSourceSchema, QuerySchema } from '../../core'
import { useDesignerContext } from '../../hooks'

const designer = useDesignerContext()
const editorOpen = shallowRef(false)
const editingId = shallowRef<string | null>(null)
const previewQueryId = shallowRef<string | null>(null)

const form = reactive({
  id: '',
  name: '',
  method: 'GET' as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: '',
  dataPath: '',
  trigger: 'pageLoad' as 'manual' | 'pageLoad',
  useMock: true,
  mockJson: '[\n  { "id": "1", "name": "示例数据 A", "status": "已完成" }\n]',
  transform: '',
})

function findSource(query: QuerySchema): DataSourceSchema | undefined {
  return designer.dataSources.value.find((ds) => ds.id === query.dataSourceId)
}

function methodLabel(query: QuerySchema): string {
  const ds = findSource(query)
  if (!ds) return 'NONE'
  if (ds.type === 'static') return 'STATIC'
  if (ds.config.useMock) return 'MOCK'
  return ds.config.method ?? 'GET'
}

function methodBadgeClass(query: QuerySchema): string {
  const label = methodLabel(query)
  if (label === 'GET') return 'bg-primary/10 text-primary'
  if (label === 'POST') return 'bg-success/10 text-success'
  if (label === 'DELETE') return 'bg-error/10 text-error'
  if (label === 'MOCK' || label === 'STATIC')
    return 'bg-warning/12 text-warning'
  return 'bg-secondary text-secondary'
}

function endpointPreview(query: QuerySchema): string {
  const ds = findSource(query)
  if (!ds) return '未关联数据源'
  if (ds.type === 'static') return `静态数据源 (${ds.name})`
  if (ds.config.useMock) return `[Mock] ${ds.config.url || ds.name}`
  return ds.config.url || '未填写请求 URL'
}

function openEditor(queryId?: string) {
  if (!queryId) {
    editingId.value = null
    form.id = `api_${Date.now().toString(36).slice(-4)}`
    form.name = '新建接口'
    form.method = 'GET'
    form.url = '/api/v1/list'
    form.dataPath = ''
    form.trigger = 'pageLoad'
    form.useMock = true
    form.mockJson =
      '[\n  { "id": "1", "name": "示例数据 A", "owner": "张三", "status": "进行中" }\n]'
    form.transform = ''
    editorOpen.value = true
    return
  }
  const query = designer.queries.value.find((q) => q.id === queryId)
  if (!query) return
  const ds = findSource(query)
  editingId.value = queryId
  form.id = query.id
  form.name = query.name
  form.method = ds?.config.method ?? 'GET'
  form.url = ds?.config.url ?? ''
  form.dataPath = ds?.config.dataPath ?? ''
  form.trigger = query.trigger ?? 'manual'
  form.useMock = ds?.type === 'static' ? true : Boolean(ds?.config.useMock)
  const sample =
    ds?.type === 'static' ? ds.config.value?.value : ds?.config.mockData
  form.mockJson = sample !== undefined ? JSON.stringify(sample, null, 2) : '[]'
  form.transform = query.transform ?? ''
  editorOpen.value = true
}

const JS_IDENTIFIER_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/

function saveApi() {
  const id = form.id.trim()
  const name = form.name.trim()
  if (!id || !name) {
    message.warning('请填写接口 ID 与名称')
    return
  }
  if (!editingId.value && !JS_IDENTIFIER_RE.test(id)) {
    message.warning(
      '接口 ID 需为合法 JS 标识符（字母、数字、_ 或 $，且不以数字开头）'
    )
    return
  }
  if (
    designer.queries.value.some((q) => q.id === id && q.id !== editingId.value)
  ) {
    message.warning(`接口 ID「${id}」已存在`)
    return
  }
  let mockData: unknown = []
  if (form.useMock) {
    try {
      mockData = JSON.parse(form.mockJson || '[]')
    } catch {
      message.warning('Mock JSON 格式不正确')
      return
    }
  }

  const existingQuery = editingId.value
    ? designer.queries.value.find((q) => q.id === editingId.value)
    : undefined
  const existingDs = existingQuery ? findSource(existingQuery) : undefined
  const isSharedDs = Boolean(
    existingDs &&
    designer.queries.value.some(
      (q) => q.id !== existingQuery?.id && q.dataSourceId === existingDs.id
    )
  )
  const dsId = existingDs && !isSharedDs ? existingDs.id : createNodeId('ds')

  let nextDs: DataSourceSchema
  if (existingDs?.type === 'static' && form.useMock) {
    nextDs = {
      ...existingDs,
      id: dsId,
      name: isSharedDs ? `${name} 数据源` : existingDs.name || `${name} 数据源`,
      type: 'static',
      config: {
        ...existingDs.config,
        dataPath: form.dataPath.trim() || undefined,
        value: { type: 'value', value: mockData },
      },
    }
  } else {
    const { value: _staticVal, ...restConfig } = existingDs?.config ?? {}
    nextDs = {
      ...existingDs,
      id: dsId,
      name:
        existingDs && !isSharedDs
          ? existingDs.name || `${name} 数据源`
          : `${name} 数据源`,
      type: 'rest',
      config: {
        ...restConfig,
        url: form.url.trim(),
        method: form.method,
        dataPath: form.dataPath.trim() || undefined,
        useMock: form.useMock,
        mockData: form.useMock ? mockData : existingDs?.config.mockData,
      },
    }
  }

  const nextQuery: QuerySchema = {
    ...existingQuery,
    id,
    name,
    dataSourceId: dsId,
    trigger: form.trigger,
    transform: form.transform.trim() || undefined,
  }

  const dsList = designer.dataSources.value.some((d) => d.id === dsId)
    ? designer.dataSources.value.map((d) => (d.id === dsId ? nextDs : d))
    : [...designer.dataSources.value, nextDs]
  const qList = editingId.value
    ? designer.queries.value.map((q) =>
        q.id === editingId.value ? nextQuery : q
      )
    : [...designer.queries.value, nextQuery]

  designer.updateDataSources(dsList, '更新接口数据源')
  designer.updateQueries(qList, '更新接口查询')
  editorOpen.value = false
  designer.runtime.runQuery(id)
  message.success(`接口「${name}」已保存`)
}

async function testQuery(id: string) {
  previewQueryId.value = id
  await designer.runtime.runQuery(id)
  const err = designer.runtime.queries[id]?.error
  if (err) message.error(err)
  else message.success(`接口 ${id} 执行成功`)
}

function removeQuery(id: string) {
  designer.updateQueries(
    designer.queries.value.filter((q) => q.id !== id),
    '删除接口'
  )
}

function formatPreview(data: unknown) {
  if (data === undefined) return 'undefined'
  try {
    return JSON.stringify(data, null, 2).slice(0, 1200)
  } catch {
    return String(data)
  }
}
</script>
