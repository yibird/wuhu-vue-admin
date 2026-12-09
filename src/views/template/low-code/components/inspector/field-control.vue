<template>
  <div class="grid gap-5">
    <div class="flex-between-center gap-6">
      <span class="inline-flex-y-center gap-4 text-xs text-secondary">
        <span>{{ field.label }}</span>
        <a-tooltip v-if="field.description" :title="field.description">
          <Icon name="i-lucide:help-circle" :size="12" class="text-muted" />
        </a-tooltip>
      </span>
      <button
        v-if="bindable"
        class="lc-fx-btn"
        :class="{ 'is-bound': isBound }"
        type="button"
        title="切换表达式绑定 (fx)"
        @click="toggleBinding"
      >
        fx
      </button>
    </div>

    <div v-if="isBound" class="grid gap-4">
      <a-input
        :value="binding"
        class="font-mono text-12px"
        placeholder="例如 queries.users.data 或 variables.count"
        @change="onBindingChange"
      />
      <div v-if="quickExprChips.length" class="flex flex-wrap gap-4">
        <button
          v-for="chip in quickExprChips"
          :key="chip.expr"
          class="lc-expr-chip"
          type="button"
          :title="chip.expr"
          @click="applyQuickExpr(chip.expr)"
        >
          {{ chip.label }}
        </button>
      </div>
      <div v-if="bindingError" class="text-11px text-error">
        {{ bindingError }}
      </div>
      <div v-else class="text-10px text-muted">
        作用域：variables / queries / user / page / app / functions
      </div>
    </div>

    <template v-else>
      <a-input
        v-if="field.type === 'text'"
        :value="stringValue"
        :placeholder="field.placeholder"
        @change="onTextInput"
      />

      <a-textarea
        v-else-if="field.type === 'textarea'"
        :value="stringValue"
        :rows="3"
        :placeholder="field.placeholder"
        @change="onTextInput"
      />

      <a-input-number
        v-else-if="field.type === 'number'"
        :value="numberValue"
        class="w-full"
        :min="field.min"
        :max="field.max"
        :step="field.step"
        :placeholder="field.placeholder"
        @change="onNumberChange"
      />

      <a-switch
        v-else-if="field.type === 'switch'"
        class="w-fit justify-self-start"
        :checked="Boolean(value)"
        @change="onBooleanChange"
      />

      <a-select
        v-else-if="field.type === 'select'"
        :value="value as never"
        class="w-full"
        :options="field.options"
        allow-clear
        @change="commit($event)"
      />

      <a-radio-group
        v-else-if="field.type === 'radio'"
        :value="value as never"
        :options="field.options"
        option-type="button"
        button-style="solid"
        @change="onRadioChange"
      />

      <a-slider
        v-else-if="field.type === 'slider'"
        :value="numberValue ?? 0"
        :min="field.min ?? 0"
        :max="field.max ?? 100"
        :step="field.step ?? 1"
        @change="commit($event)"
      />

      <div v-else-if="field.type === 'color'" class="flex-y-center gap-6">
        <input
          class="size-32 shrink-0 cursor-pointer rounded-6 b-1-secondary bg-transparent p-0"
          type="color"
          :value="colorValue"
          @input="onColorInput"
        />
        <a-input
          :value="stringValue"
          placeholder="#1677ff"
          @change="onTextInput"
        />
      </div>

      <div v-else-if="field.type === 'icon'" class="flex-y-center gap-6">
        <span
          class="size-32 inline-flex shrink-0 items-center justify-center rounded-6 bg-secondary text-primary"
        >
          <Icon :name="stringValue || 'i-lucide:box'" :size="16" />
        </span>
        <a-input
          :value="stringValue"
          placeholder="i-lucide:plus"
          @change="onTextInput"
        />
      </div>

      <OptionListEditor
        v-else-if="field.type === 'options'"
        :model-value="value"
        :label="field.label"
        @update:model-value="commit($event)"
      />

      <OptionListEditor
        v-else-if="field.type === 'columns'"
        :model-value="value"
        label="列"
        label-key="title"
        value-key="dataIndex"
        default-value="field"
        @update:model-value="commit($event)"
      />

      <JsonFieldEditor
        v-else-if="field.type === 'json' || field.type === 'rules'"
        :model-value="value"
        :rows="field.type === 'rules' ? 3 : 4"
        :placeholder="field.type === 'rules' ? '[]' : '{}'"
        @update:model-value="commit($event)"
      />

      <div v-else class="text-11px text-muted">
        暂不支持字段类型：{{ field.type }}
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components/icon'

import { validateExpression } from '../../core'
import type { FlatNodeRecord, PropField } from '../../core'
import { useDesignerContext } from '../../hooks'
import JsonFieldEditor from './json-field-editor.vue'
import OptionListEditor from './option-list-editor.vue'

const props = defineProps<{
  node: FlatNodeRecord
  field: PropField
}>()

const designer = useDesignerContext()
const bindingError = shallowRef('')

const bindable = computed(() => props.field.bindable !== false)
const binding = computed(() => props.node.bindings?.[props.field.key])
const isBound = computed(
  () => binding.value !== undefined && binding.value !== null
)
const value = computed(() => props.node.props?.[props.field.key])
const stringValue = computed(() =>
  value.value === undefined || value.value === null ? '' : String(value.value)
)
const numberValue = computed(() =>
  typeof value.value === 'number' ? value.value : undefined
)
const colorValue = computed(() => {
  const text = stringValue.value
  return /^#[0-9a-fA-F]{6}$/.test(text) ? text : '#1677ff'
})

function commit(next: unknown, mergeKey?: string) {
  designer.updateNode(
    props.node.id,
    { props: { [props.field.key]: next } },
    {
      label: `修改 ${props.field.label}`,
      mergeKey: mergeKey ?? `prop:${props.node.id}:${props.field.key}`,
    }
  )
}

function onTextInput(event: Event) {
  commit((event.target as HTMLInputElement).value)
}

function onNumberChange(next: number | string | null) {
  if (next === null || next === '') {
    commit(undefined)
    return
  }
  const num = Number(next)
  commit(Number.isFinite(num) ? num : undefined)
}

function onBooleanChange(next: unknown) {
  commit(Boolean(next))
}

function onRadioChange(event: unknown) {
  const extracted =
    event && typeof event === 'object' && 'target' in event
      ? (event as { target: { value: unknown } }).target.value
      : event
  commit(extracted)
}

function onColorInput(event: Event) {
  commit((event.target as HTMLInputElement).value)
}

function toggleBinding() {
  if (isBound.value) {
    designer.setBinding(props.node.id, props.field.key, undefined)
    bindingError.value = ''
    return
  }
  const fallback = value.value === undefined ? '' : String(value.value)
  designer.setBinding(props.node.id, props.field.key, fallback)
}

const quickExprChips = computed(() => {
  const chips: { label: string; expr: string }[] = []
  for (const q of designer.queries.value.slice(0, 3)) {
    chips.push({ label: `接口:${q.id}`, expr: `queries.${q.id}.data` })
  }
  for (const v of designer.variables.value.slice(0, 3)) {
    chips.push({ label: `变量:${v.name}`, expr: `variables.${v.name}` })
  }
  chips.push({ label: '用户名', expr: 'user.name' })
  return chips
})

function applyQuickExpr(expr: string) {
  bindingError.value = ''
  designer.setBinding(props.node.id, props.field.key, expr)
}

function onBindingChange(event: Event) {
  const expression = (event.target as HTMLInputElement).value
  if (expression.trim()) {
    const result = validateExpression(expression)
    bindingError.value = result.valid ? '' : (result.error ?? '表达式无效')
  } else {
    bindingError.value = ''
  }
  designer.setBinding(props.node.id, props.field.key, expression)
}
</script>

<style scoped lang="less">
.lc-fx-btn {
  padding: 0 5px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  font-weight: 600;
  line-height: 16px;
  color: rgb(var(--w-text-muted));
  cursor: pointer;
  background: transparent;
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 4px;
  transition: all 140ms ease;

  &:hover {
    color: rgb(var(--w-color-primary));
    border-color: rgb(var(--w-color-primary) / 40%);
  }

  &.is-bound {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 10%);
    border-color: rgb(var(--w-color-primary) / 40%);
  }
}

.lc-expr-chip {
  padding: 1px 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  color: rgb(var(--w-color-primary));
  cursor: pointer;
  background: rgb(var(--w-color-primary) / 8%);
  border: 1px solid rgb(var(--w-color-primary) / 22%);
  border-radius: 4px;
  transition: background-color 140ms ease;

  &:hover {
    background: rgb(var(--w-color-primary) / 16%);
  }
}
</style>
