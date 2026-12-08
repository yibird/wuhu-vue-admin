<template>
  <a-modal
    :open="open"
    title="应用 Schema（v3.0.0）"
    :width="880"
    :footer="null"
    :destroy-on-hidden="true"
    @cancel="emits('close')"
  >
    <div class="grid gap-10">
      <div class="flex-between-center gap-8">
        <span class="text-xs text-secondary">
          Schema 是整个设计器与运行时的唯一事实来源，导入时自动兼容 v2/v3
          协议并校验结构
        </span>
        <div class="flex shrink-0 gap-6">
          <a-button @click="format">格式化</a-button>
          <a-button @click="copy">复制</a-button>
          <a-button @click="download">导出 JSON</a-button>
          <a-button type="primary" @click="apply"> 校验并应用 </a-button>
        </div>
      </div>

      <div class="h-540px overflow-hidden rounded-8 b-1-secondary">
        <CodeEditor v-model="code" language="json" />
      </div>

      <div
        v-if="error"
        class="rounded-6 bg-error/8 px-10 py-6 text-xs text-error"
      >
        {{ error }}
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import { shallowRef, watch } from 'vue'
import { CodeEditor } from '@/components/code-editor'
import { useDesignerContext } from '../hooks'

const props = defineProps<{ open: boolean }>()
const emits = defineEmits<{ close: [] }>()

const designer = useDesignerContext()
const code = shallowRef('')
const error = shallowRef('')

watch(
  () => props.open,
  (open) => {
    if (!open) return
    error.value = ''
    code.value = JSON.stringify(designer.exportSchema(), null, 2)
  }
)

function format() {
  try {
    code.value = JSON.stringify(JSON.parse(code.value), null, 2)
    error.value = ''
  } catch {
    error.value = 'JSON 语法格式有误，无法格式化'
  }
}

async function copy() {
  await navigator.clipboard.writeText(code.value)
  message.success('Schema JSON 已复制到剪贴板')
}

function download() {
  const blob = new Blob([code.value], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${designer.app.value.id}.schema.json`
  link.click()
  URL.revokeObjectURL(url)
}

function apply() {
  let parsed: unknown
  try {
    parsed = JSON.parse(code.value)
  } catch {
    error.value = 'JSON 语法格式有误'
    return
  }

  const res = designer.importSchema(parsed)
  if (!res.ok) {
    error.value = `Schema 校验失败：${res.errors.join('；')}`
    return
  }
  error.value = ''
  message.success('Schema 已校验并应用到设计器')
  emits('close')
}
</script>
