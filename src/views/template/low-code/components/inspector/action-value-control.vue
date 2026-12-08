<template>
  <div class="grid gap-5">
    <div class="flex-between-center gap-6">
      <span class="text-11px text-secondary">{{ field.label }}</span>
      <a-segmented
        :value="mode"
        :options="[
          { label: '值', value: 'value' },
          { label: '表达式', value: 'expression' },
        ]"
        @change="switchMode"
      />
    </div>

    <a-input
      v-if="mode === 'expression'"
      :value="text"
      class="font-mono text-12px"
      placeholder="输入表达式，如 queries.users.data"
      @change="commit(($event.target as HTMLInputElement).value)"
    />

    <a-select
      v-else-if="field.type === 'select'"
      :value="current as never"
      class="w-full"
      :options="field.options"
      @change="commit($event)"
    />

    <a-select
      v-else-if="selectOptions"
      :value="current as never"
      class="w-full"
      :options="selectOptions"
      show-search
      option-filter-prop="label"
      :placeholder="field.placeholder"
      @change="commit($event)"
    />

    <a-input-number
      v-else-if="field.type === 'number'"
      :value="typeof current === 'number' ? current : undefined"
      class="w-full"
      @change="commit($event)"
    />

    <a-switch
      v-else-if="field.type === 'switch'"
      class="w-fit justify-self-start"
      :checked="Boolean(current)"
      @change="commit($event)"
    />

    <a-textarea
      v-else-if="field.type === 'textarea' || field.type === 'json'"
      :value="text"
      :rows="2"
      class="font-mono text-12px"
      :placeholder="field.placeholder"
      @change="commitJsonOrText(($event.target as HTMLTextAreaElement).value)"
    />

    <a-input
      v-else
      :value="text"
      :placeholder="field.placeholder"
      @change="commit(($event.target as HTMLInputElement).value)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { parseValueSchema } from '../../core/runtime'
import { useDesignerContext } from '../../hooks'
import type { ActionParamField } from '../../core/runtime'
import type { ValueSchema } from '../../core/schema/types'

const props = defineProps<{
  value: unknown
  field: ActionParamField
}>()

const emits = defineEmits<{ 'update:value': [value: ValueSchema] }>()

const designer = useDesignerContext()

const schemaValue = computed<ValueSchema>(
  () =>
    parseValueSchema(props.value) ?? {
      type: 'value',
      value: props.value,
    }
)

const mode = computed(() =>
  schemaValue.value.type === 'expression' ? 'expression' : 'value'
)
const current = computed(() => schemaValue.value.value)
const text = computed(() => {
  if (current.value === undefined || current.value === null) return ''
  if (typeof current.value === 'object') {
    try {
      return JSON.stringify(current.value)
    } catch {
      return ''
    }
  }
  return String(current.value)
})

const selectOptions = computed(() => {
  switch (props.field.type) {
    case 'query':
      return designer.queries.value.map((q) => ({
        label: q.name || q.id,
        value: q.id,
      }))
    case 'workflow':
      return designer.workflows.value.map((w) => ({
        label: w.name,
        value: w.id,
      }))
    case 'variable':
      return designer.variables.value.map((v) => ({
        label: v.name,
        value: v.name,
      }))
    case 'page':
      return designer.pagesMeta.value.map((p) => ({
        label: p.name,
        value: p.path,
      }))
    default:
      return undefined
  }
})

function commit(value: unknown) {
  if (mode.value === 'expression') {
    emits('update:value', {
      type: 'expression',
      value: value === undefined || value === null ? '' : String(value),
    })
  } else {
    emits('update:value', { type: 'value', value })
  }
}

function commitJsonOrText(raw: string) {
  if (props.field.type === 'json') {
    try {
      commit(JSON.parse(raw))
      return
    } catch {
      // 保留文本，等待用户编辑完整 JSON
    }
  }
  commit(raw)
}

function switchMode(next: string | number) {
  if (next === 'expression') {
    emits('update:value', { type: 'expression', value: text.value })
  } else {
    emits('update:value', { type: 'value', value: current.value })
  }
}
</script>
