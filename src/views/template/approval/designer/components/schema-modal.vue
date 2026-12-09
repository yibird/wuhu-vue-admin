<template>
  <a-modal
    v-model:open="open"
    destroy-on-hidden
    :footer="null"
    :width="920"
    :z-index="1020"
    title="表单 Schema"
  >
    <div class="grid gap-10">
      <div class="flex flex-wrap items-center justify-between gap-8">
        <span class="text-xs text-secondary">
          表单 Schema 支持直接编辑导入或导出持久化
        </span>
        <div class="flex items-center gap-8">
          <a-button v-if="!editMode" @click="enterEditMode">
            <template #icon><Icon name="i-lucide:pencil" /></template>
            编辑 / 导入
          </a-button>
          <template v-else>
            <a-button @click="cancelEdit">取消</a-button>
            <a-button type="primary" @click="applyFormDraft">
              <template #icon><Icon name="i-lucide:check" /></template>
              校验并应用
            </a-button>
          </template>
          <a-button v-if="!editMode" @click="copyFormSchema">
            <template #icon><Icon name="i-lucide:copy" /></template>
            复制
          </a-button>
          <a-button v-if="!editMode" type="primary" @click="downloadFormSchema">
            <template #icon><Icon name="i-lucide:download" /></template>
            下载 JSON
          </a-button>
        </div>
      </div>

      <a-alert v-if="editError" type="error" show-icon :title="editError" />

      <div class="h-460 overflow-hidden rounded-8 b-1-secondary">
        <CodeEditor v-if="editMode" v-model="draftFormJson" language="json" />
        <CodeEditor
          v-else
          :model-value="formSchemaText"
          language="json"
          readonly
        />
      </div>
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

const editMode = shallowRef(false)
const draftFormJson = shallowRef('')
const editError = shallowRef('')

watch(open, (visible) => {
  if (!visible) {
    editMode.value = false
    editError.value = ''
  }
})

const formSchema = computed(() => props.schema.formSchema)
const formSchemaText = computed(() => JSON.stringify(formSchema.value, null, 2))
const formFileName = computed(
  () => `${props.schema.settings.id || 'approval'}.form.schema.json`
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

async function copyFormSchema() {
  await navigator.clipboard.writeText(formSchemaText.value)
  message.success('表单 Schema 已复制')
}

function downloadFormSchema() {
  const blob = new Blob([formSchemaText.value], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = formFileName.value
  link.click()
  URL.revokeObjectURL(url)
}
</script>
