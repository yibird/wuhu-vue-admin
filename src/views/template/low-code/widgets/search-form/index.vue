<template>
  <div
    v-bind="$attrs"
    class="w-full rounded-8 bg-container p-14"
    :class="{ 'b-1-secondary': bordered }"
  >
    <a-form
      layout="inline"
      :model="resolvedModel"
      class="flex flex-wrap items-center gap-10"
      @finish="handleSearch"
    >
      <slot />
      <div class="ml-auto flex items-center gap-8">
        <a-button
          type="primary"
          html-type="submit"
          @click.prevent="handleSearch"
        >
          <Icon name="i-lucide:search" :size="13" class="mr-5" />
          {{ searchText }}
        </a-button>
        <a-button v-if="showReset" @click="handleReset">
          <Icon name="i-lucide:rotate-ccw" :size="13" class="mr-5" />
          {{ resetText }}
        </a-button>
      </div>
    </a-form>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import type { Ref } from 'vue'
import { Icon } from '@/components/icon'
import {
  provideWidgetFormModel,
  useExposeWidgetMethods,
} from '../../config/sdk'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    searchText?: string
    resetText?: string
    showReset?: boolean
    bordered?: boolean
    model?: Record<string, unknown>
  }>(),
  {
    searchText: '查询',
    resetText: '重置',
    showReset: true,
    bordered: true,
    model: undefined,
  }
)

const emits = defineEmits<{
  search: [values: Record<string, unknown>]
  reset: [values: Record<string, unknown>]
}>()

const internalModel = reactive<Record<string, unknown>>({})
const resolvedModel = computed(() => props.model ?? internalModel)

provideWidgetFormModel(resolvedModel as Ref<Record<string, unknown>>)

function handleSearch() {
  emits('search', { ...resolvedModel.value })
}

function handleReset() {
  for (const key of Object.keys(resolvedModel.value)) {
    delete resolvedModel.value[key]
  }
  emits('reset', {})
}

useExposeWidgetMethods({
  search: () => {
    handleSearch()
    return { ...resolvedModel.value }
  },
  resetFields: () => handleReset(),
  getFieldsValue: () => ({ ...resolvedModel.value }),
  setFieldsValue: (values) => {
    if (values && typeof values === 'object') {
      Object.assign(resolvedModel.value, values as Record<string, unknown>)
    }
  },
})
</script>
