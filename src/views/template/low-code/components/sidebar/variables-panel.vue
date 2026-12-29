<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden">
    <div
      class="shrink-0 flex-between-center border-0 b-b-1-secondary px-10 py-8"
    >
      <span class="text-12px text-main font-600">
        变量状态 ({{ designer.variables.value.length }})
      </span>
      <a-button size="small" type="primary" @click="openCreate">
        <template #icon><Icon name="i-lucide:plus" :size="12" /></template>
        新建变量
      </a-button>
    </div>

    <div class="min-h-0 flex-1 w-full overflow-hidden">
      <Scrollbar class="h-full" :classes="{ wrap: 'overflow-x-hidden!' }">
        <div class="flex flex-col gap-8 p-10 w-full min-w-0 box-border">
          <div
            v-for="item in designer.variables.value"
            :key="item.id"
            class="min-w-0 w-full box-border overflow-hidden rounded-8 b-1-secondary bg-container p-10"
          >
            <div class="flex-between-center gap-6">
              <div class="flex-y-center min-w-0 gap-6">
                <span class="truncate text-12px text-main font-600 font-mono">
                  {{ item.name }}
                </span>
                <span
                  class="rounded-4 bg-primary/10 px-5 py-0.5 text-10px text-primary"
                >
                  {{ item.type }}
                </span>
                <span
                  class="rounded-4 bg-secondary px-5 py-0.5 text-10px text-muted"
                >
                  {{ item.scope === 'app' ? '应用' : '页面' }}
                </span>
              </div>
              <div class="flex-y-center shrink-0 gap-2">
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  title="编辑变量"
                  @click="openEdit(item)"
                >
                  <Icon name="i-lucide:pencil" :size="12" />
                </button>
                <button
                  class="toolbar-icon-button-sm"
                  type="button"
                  title="删除变量"
                  @click="removeVariable(item.id)"
                >
                  <Icon name="i-lucide:trash-2" :size="12" />
                </button>
              </div>
            </div>

            <div v-if="item.description" class="mt-4 text-11px text-muted">
              {{ item.description }}
            </div>

            <div
              class="mt-6 min-w-0 overflow-hidden rounded-5 bg-secondary px-7 py-5 text-11px"
            >
              <div class="flex-between-center gap-6 text-10px text-muted">
                <span class="shrink-0">实时运行值</span>
                <button
                  class="shrink-0 border-0 bg-transparent p-0 text-10px text-primary cursor-pointer"
                  type="button"
                  @click="copyExpr(item.name)"
                >
                  复制表达式
                </button>
              </div>
              <div class="mt-2 truncate font-mono text-main">
                {{ formatRuntimeVal(designer.runtime.variables[item.name]) }}
              </div>
            </div>
          </div>

          <div
            v-if="!designer.variables.value.length"
            class="py-24 text-center text-xs text-muted"
          >
            暂无变量，可声明页面或应用状态供组件与事件流绑定
          </div>
        </div>
      </Scrollbar>
    </div>

    <a-modal
      v-model:open="modalOpen"
      :title="editingId ? '编辑变量' : '新建变量'"
      :width="440"
      ok-text="保存"
      cancel-text="取消"
      @ok="saveVariable"
    >
      <div class="grid gap-10 py-6">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">变量标识（英文 camelCase）</span>
          <a-input v-model:value="form.name" placeholder="例如 activeTab" />
        </label>
        <div class="grid grid-cols-2 gap-10">
          <label class="grid gap-4">
            <span class="text-xs text-secondary">数据类型</span>
            <a-select
              v-model:value="form.type"
              :options="[
                { label: '字符串 (string)', value: 'string' },
                { label: '数字 (number)', value: 'number' },
                { label: '布尔 (boolean)', value: 'boolean' },
                { label: '对象/数组 (json)', value: 'json' },
              ]"
            />
          </label>
          <label class="grid gap-4">
            <span class="text-xs text-secondary">作用域</span>
            <a-select
              v-model:value="form.scope"
              :options="[
                { label: '页面级 (page)', value: 'page' },
                { label: '应用级 (app)', value: 'app' },
              ]"
            />
          </label>
        </div>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">初始值</span>
          <a-textarea
            v-model:value="form.initialText"
            :rows="3"
            class="font-mono text-12px"
            :placeholder="initialPlaceholder"
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">备注说明（可选）</span>
          <a-input
            v-model:value="form.description"
            placeholder="说明变量用途"
          />
        </label>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import { computed, reactive, shallowRef } from 'vue'
import { Icon } from '@/components'
import { isObject } from '@/utils/is'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'

import { createNodeId } from '../../core'
import type { VariableSchema } from '../../core'
import { useDesignerContext } from '../../hooks'

const designer = useDesignerContext()
const modalOpen = shallowRef(false)
const editingId = shallowRef<string | null>(null)

const form = reactive({
  name: '',
  type: 'string' as VariableSchema['type'],
  scope: 'page' as VariableSchema['scope'],
  initialText: '',
  description: '',
})

const initialPlaceholder = computed(() => {
  if (form.type === 'number') return '0'
  if (form.type === 'boolean') return 'true / false'
  if (form.type === 'json') return '{"key": "value"} 或 []'
  return '默认值文本'
})

function openCreate() {
  editingId.value = null
  form.name = ''
  form.type = 'string'
  form.scope = 'page'
  form.initialText = ''
  form.description = ''
  modalOpen.value = true
}

function openEdit(item: VariableSchema) {
  editingId.value = item.id
  form.name = item.name
  form.type = item.type
  form.scope = item.scope
  const val = item.initial?.value
  form.initialText =
    val === undefined
      ? ''
      : isObject(val)
        ? JSON.stringify(val, null, 2)
        : String(val)
  form.description = item.description ?? ''
  modalOpen.value = true
}

function parseInitialValue(): { ok: boolean; value: unknown } {
  const text = form.initialText.trim()
  if (form.type === 'number') {
    const num = Number(text || 0)
    return Number.isFinite(num)
      ? { ok: true, value: num }
      : { ok: false, value: 0 }
  }
  if (form.type === 'boolean') {
    return { ok: true, value: text === 'true' || text === '1' }
  }
  if (form.type === 'json') {
    if (!text) return { ok: true, value: {} }
    try {
      return { ok: true, value: JSON.parse(text) }
    } catch {
      return { ok: false, value: {} }
    }
  }
  return { ok: true, value: form.initialText }
}

const JS_IDENTIFIER_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/

function saveVariable() {
  const name = form.name.trim()
  if (!name) {
    message.warning('请输入变量名')
    return
  }
  if (!JS_IDENTIFIER_RE.test(name)) {
    message.warning(
      '变量名需为合法 JS 标识符（字母、数字、_ 或 $，且不以数字开头）'
    )
    return
  }
  if (
    designer.variables.value.some(
      (v) => v.name === name && v.id !== editingId.value
    )
  ) {
    message.warning(`变量名「${name}」已存在`)
    return
  }
  const parsed = parseInitialValue()
  if (!parsed.ok) {
    message.warning('初始值格式与所选数据类型不匹配')
    return
  }
  const record: VariableSchema = {
    id: editingId.value ?? createNodeId('var'),
    name,
    type: form.type,
    scope: form.scope,
    initial: { type: 'value', value: parsed.value },
    description: form.description.trim() || undefined,
  }
  const next = editingId.value
    ? designer.variables.value.map((v) =>
        v.id === editingId.value ? record : v
      )
    : [...designer.variables.value, record]
  designer.updateVariables(next, editingId.value ? '更新变量' : '新建变量')
  designer.runtime.setVariable(name, parsed.value)
  modalOpen.value = false
  message.success(`变量 ${name} 已保存`)
}

function removeVariable(id: string) {
  designer.updateVariables(
    designer.variables.value.filter((v) => v.id !== id),
    '删除变量'
  )
}

function formatRuntimeVal(val: unknown): string {
  if (val === undefined) return 'undefined'
  if (val === null) return 'null'
  if (isObject(val)) return JSON.stringify(val)
  return String(val)
}

async function copyExpr(name: string) {
  await navigator.clipboard.writeText(`variables.${name}`)
  message.success(`已复制 variables.${name}`)
}
</script>
