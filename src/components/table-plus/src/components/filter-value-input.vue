<template>
  <a-select
    v-if="field?.type === 'select' && !isUnary"
    :value="selectValue"
    :mode="isMulti ? 'multiple' : undefined"
    :size="size"
    :disabled="isDisabled"
    :options="selectOptions"
    :placeholder="placeholder"
    max-tag-count="responsive"
    allow-clear
    show-search
    option-filter-prop="label"
    @update:value="handleSelectChange"
    @open-change="emit('overlayOpenChange', $event)"
  />

  <a-input-number
    v-else-if="field?.type === 'number' && !isUnary"
    :value="numberValue"
    :size="size"
    :disabled="isDisabled"
    :placeholder="placeholder"
    @update:value="handleNumberChange"
    @press-enter="emit('pressEnter')"
  />

  <a-date-picker
    v-else-if="field?.type === 'date' && !isUnary"
    :value="dateValue"
    :size="size"
    :disabled="isDisabled"
    :placeholder="placeholder"
    format="YYYY-MM-DD"
    @change="handleDateChange"
    @open-change="emit('overlayOpenChange', $event)"
  />

  <a-input
    v-else
    :value="textValue"
    :size="size"
    :disabled="isDisabled"
    :placeholder="placeholder"
    allow-clear
    @update:value="handleTextChange"
    @press-enter="emit('pressEnter')"
  />
</template>

<script lang="ts" setup>
import dayjs from 'dayjs'
import {
  isMultiValueFilterOperator,
  isUnaryFilterOperator,
} from '@/components/table-plus/src/filter'
import { isNullish } from '@/utils/is'
import type {
  TablePlusFilterCondition,
  TablePlusFilterFieldMeta,
  TablePlusFilterOperator,
} from '@/components/table-plus/src/types'
import type { Dayjs } from 'dayjs'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 当前筛选字段元信息
     */
    field?: TablePlusFilterFieldMeta

    /**
     * @desc 当前选中的操作符
     */
    operator?: TablePlusFilterOperator

    /**
     * @desc 当前筛选值
     */
    value?: TablePlusFilterCondition['value']

    /**
     * @desc 控件尺寸
     *
     * @default 'middle'
     */
    size?: 'small' | 'middle'

    /**
     * @desc 是否强制禁用
     *
     * @default false
     */
    disabled?: boolean
  }>(),
  {
    size: 'middle',
    disabled: false,
  }
)

const emit = defineEmits<{
  /**
   * @desc 筛选值变更
   */
  'update:value': [value: TablePlusFilterCondition['value']]

  /**
   * @desc 内置下拉或日期弹层显隐变化（供外层浮层防误关闭）
   */
  overlayOpenChange: [open: boolean]

  /**
   * @desc 输入框按下回车
   */
  pressEnter: []
}>()

const isUnary = computed(() => isUnaryFilterOperator(props.operator))
const isMulti = computed(() => isMultiValueFilterOperator(props.operator))
const isDisabled = computed(
  () => props.disabled || !props.field || !props.operator || isUnary.value
)

const placeholder = computed(() => {
  if (isUnary.value) return '无需输入'
  if (props.field?.type === 'select') return '请选择'
  if (props.field?.type === 'date') return '请选择日期'
  return '请输入'
})

const selectOptions = computed(() => props.field?.options ?? [])

const selectValue = computed(() => {
  if (isMulti.value) {
    if (Array.isArray(props.value)) return props.value
    return props.value !== undefined && props.value !== '' ? [props.value] : []
  }
  if (Array.isArray(props.value)) return props.value[0]
  return props.value
})

const numberValue = computed(() =>
  typeof props.value === 'number' ? props.value : undefined
)

const dateValue = computed<Dayjs | null>(() => {
  if (typeof props.value !== 'string' || !props.value) return null
  const parsed = dayjs(props.value)
  return parsed.isValid() ? parsed : null
})

const textValue = computed(() => {
  if (isUnary.value) return ''
  if (typeof props.value === 'string' || typeof props.value === 'number') {
    return String(props.value)
  }
  return ''
})

function handleSelectChange(next: unknown) {
  if (isNullish(next) || next === '') {
    emit('update:value', undefined)
    return
  }
  if (Array.isArray(next)) {
    const normalized = next.filter(
      (item): item is string | number =>
        typeof item === 'string' || typeof item === 'number'
    )
    emit('update:value', normalized.length > 0 ? normalized : undefined)
    return
  }
  if (typeof next === 'string' || typeof next === 'number') {
    emit('update:value', next)
  }
}

function handleNumberChange(next: unknown) {
  emit('update:value', typeof next === 'number' ? next : undefined)
}

function handleDateChange(_date: unknown, dateString: string | string[]) {
  const next = Array.isArray(dateString) ? dateString[0] : dateString
  emit('update:value', next ? next : undefined)
}

function handleTextChange(next: unknown) {
  const str = typeof next === 'string' ? next : ''
  emit('update:value', str ? str : undefined)
}
</script>
