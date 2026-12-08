<template>
  <a-modal
    v-model:open="open"
    destroy-on-hidden
    :footer="null"
    :width="920"
    title="Schema 数据"
  >
    <div class="grid gap-10">
      <div class="flex flex-wrap items-center justify-between gap-8">
        <span class="text-xs text-secondary">
          表单 Schema 支持直接编辑导入或导出持久化
        </span>
        <div class="flex items-center gap-8">
          <a-button
            v-if="activeTab === 'form' && !editMode"
            @click="enterEditMode"
          >
            <template #icon><Icon name="i-lucide:pencil" /></template>
            编辑 / 导入
          </a-button>
          <template v-if="activeTab === 'form' && editMode">
            <a-button @click="cancelEdit">取消</a-button>
            <a-button type="primary" @click="applyFormDraft">
              <template #icon><Icon name="i-lucide:check" /></template>
              校验并应用
            </a-button>
          </template>
          <a-button v-if="!editMode" @click="copyCurrent">
            <template #icon><Icon name="i-lucide:copy" /></template>
            复制
          </a-button>
          <a-button v-if="!editMode" type="primary" @click="downloadCurrent">
            <template #icon><Icon name="i-lucide:download" /></template>
            下载 JSON
          </a-button>
        </div>
      </div>

      <a-alert v-if="editError" type="error" show-icon :title="editError" />

      <a-tabs v-model:active-key="activeTab">
        <a-tab-pane key="form" tab="表单 Schema">
          <div class="h-460 overflow-hidden rounded-8 b-1-secondary">
            <CodeEditor
              v-if="editMode"
              v-model="draftFormJson"
              language="json"
            />
            <CodeEditor
              v-else
              :model-value="formSchemaText"
              language="json"
              readonly
            />
          </div>
        </a-tab-pane>
        <a-tab-pane key="workflow" tab="流程 Schema">
          <div class="h-460 overflow-hidden rounded-8 b-1-secondary">
            <CodeEditor
              :model-value="workflowSchemaText"
              language="json"
              readonly
            />
          </div>
        </a-tab-pane>
      </a-tabs>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { message } from 'antdv-next'
import { CodeEditor } from '@/components/code-editor'
import { Icon } from '@/components/icon'
import type {
  ApprovalFormSchema,
  ApprovalWorkflowSchema,
} from '@/components/approval-designer'
import { parseFormSchemaJson, validateFormSchema } from './form-designer/schema'

const props = defineProps<{
  /**
   * @desc 当前审批流完整 Schema
   */
  schema: ApprovalWorkflowSchema
}>()

const emits = defineEmits<{
  'apply-form-schema': [formSchema: ApprovalFormSchema]
}>()

const open = defineModel<boolean>('open', { required: true })

const activeTab = shallowRef<'form' | 'workflow'>('form')
const editMode = shallowRef(false)
const draftFormJson = shallowRef('')
const editError = shallowRef('')

watch(open, (visible) => {
  if (!visible) {
    editMode.value = false
    editError.value = ''
  }
})

watch(activeTab, () => {
  editMode.value = false
  editError.value = ''
})

const formSchema = computed(() => props.schema.formSchema)

const workflowSchema = computed(() => ({
  $schema: 'https://wuhu.dev/schemas/approval-workflow/v1.json',
  version: props.schema.settings.version,
  workflowId: props.schema.settings.id,
  settings: props.schema.settings,
  nodes: props.schema.nodes,
  extensions: props.schema.extensions,
}))

const formSchemaText = computed(() => JSON.stringify(formSchema.value, null, 2))
const workflowSchemaText = computed(() =>
  JSON.stringify(workflowSchema.value, null, 2)
)

const currentSchema = computed(() =>
  activeTab.value === 'form' ? formSchema.value : workflowSchema.value
)
const currentSchemaText = computed(() =>
  activeTab.value === 'form' ? formSchemaText.value : workflowSchemaText.value
)
const currentFileName = computed(() =>
  activeTab.value === 'form'
    ? `${props.schema.settings.id || 'approval'}.form.schema.json`
    : `${props.schema.settings.id || 'approval'}.workflow.schema.json`
)

function enterEditMode() {
  draftFormJson.value = formSchemaText.value
  editError.value = ''
  editMode.value = true
}

function cancelEdit() {
  editMode.value = false
  editError.value = ''
}

function applyFormDraft() {
  const parsed = parseFormSchemaJson(draftFormJson.value)
  if (!parsed.schema) {
    editError.value = parsed.error ?? 'Schema 解析失败'
    return
  }
  const errors = validateFormSchema(parsed.schema).filter(
    (issue) => issue.level === 'error'
  )
  if (errors.length > 0) {
    editError.value = `校验未通过：${errors[0].title}（${errors[0].description}）`
    return
  }

  emits('apply-form-schema', parsed.schema)
  editMode.value = false
  editError.value = ''
  message.success('表单 Schema 已校验并应用')
}

async function copyCurrent() {
  await navigator.clipboard.writeText(currentSchemaText.value)
  message.success(
    activeTab.value === 'form' ? '表单 Schema 已复制' : '流程 Schema 已复制'
  )
}

function downloadCurrent() {
  const blob = new Blob([JSON.stringify(currentSchema.value, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = currentFileName.value
  link.click()
  URL.revokeObjectURL(url)
}
</script>
