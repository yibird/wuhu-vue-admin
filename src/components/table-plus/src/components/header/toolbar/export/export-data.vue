<template>
  <a-modal
    v-model:open="open"
    centered
    :width="1040"
    :z-index="1100"
    :footer="null"
    destroy-on-hidden
  >
    <template #title>
      <div class="flex items-center gap-8">
        <span class="text-md text-main font-600">导出数据</span>
        <span
          v-if="presets.length > 0"
          class="rounded-4 bg-fill px-6 py-1 text-xs text-secondary font-400"
        >
          {{ presets.length }} 个预设
        </span>
      </div>
    </template>

    <div class="mb-12 flex items-center justify-end">
      <a-button type="primary" :disabled="isCreating" @click="startCreate">
        <template #icon>
          <Icon name="i-lucide:plus" :size="15" />
        </template>
        添加预设
      </a-button>
    </div>

    <div
      class="grid h-610 max-h-[78vh] grid-cols-[232px_minmax(0,1fr)] overflow-hidden rounded-8 b-1-muted"
    >
      <PresetSidebar
        :items="presets"
        :selected-name="selectedName"
        :is-creating="isCreating"
        :draft-name="presetName"
        @select="selectPreset"
        @delete="handleDeletePreset"
        @reorder="reorderPresets"
      >
        <template #top>
          <div class="flex-none b-b-1-muted p-6">
            <div
              class="custom-export-item"
              :class="{ 'is-active': isCustomExport }"
              role="button"
              tabindex="0"
              @click="selectCustomExport"
              @keydown.enter="selectCustomExport"
            >
              <Icon
                name="i-lucide:sliders-horizontal"
                :size="15"
                class="shrink-0"
              />
              <span class="min-w-0 flex-1 truncate text-sm">自定义导出</span>
            </div>
          </div>
        </template>
      </PresetSidebar>

      <!-- 右侧：自定义导出展示纯净表单，选中或新建预设时直接可编辑 -->
      <section class="min-h-0 flex flex-col bg-container">
        <div class="min-h-0 flex flex-1 flex-col p-16">
          <div
            v-if="isPresetSelected"
            class="mb-12 grid flex-none grid-cols-[60px_minmax(0,1fr)] items-center gap-x-12 gap-y-10 b-b-1-muted pb-12"
          >
            <label
              :for="nameInputId"
              class="whitespace-nowrap text-sm text-secondary"
            >
              预设名称
            </label>
            <a-input
              :id="nameInputId"
              ref="nameInputRef"
              v-model:value="presetName"
              placeholder="请输入预设名称"
              allow-clear
              :maxlength="20"
              @press-enter="handleSavePreset"
            />

            <span class="whitespace-nowrap text-sm text-secondary">
              设为默认
            </span>
            <div class="flex items-center gap-10">
              <a-switch v-model:checked="isDefault" />
              <span class="text-xs text-muted">打开导出时自动应用</span>
            </div>

            <span class="whitespace-nowrap text-sm text-secondary">
              是否公开
            </span>
            <div class="flex items-center gap-10">
              <a-switch v-model:checked="isPublic" />
              <span class="text-xs text-muted">公开后其他成员可见并使用</span>
            </div>
          </div>

          <div class="mb-12 grid flex-none grid-cols-3 gap-10">
            <div>
              <div class="mb-4 text-xs text-secondary">文件格式</div>
              <a-select
                v-model:value="format"
                class="w-full"
                :options="FORMAT_OPTIONS"
              />
            </div>
            <div>
              <div class="mb-4 text-xs text-secondary">文件名</div>
              <a-input
                v-model:value="filename"
                placeholder="请输入文件名"
                allow-clear
              />
            </div>
            <div>
              <div class="mb-4 text-xs text-secondary">导出模板</div>
              <a-select
                v-model:value="template"
                class="w-full"
                :options="TEMPLATE_OPTIONS"
              />
            </div>
          </div>

          <ColumnPicker
            :key="pickerKey"
            v-model="selectedColumns"
            :columns="columnMetas"
            fill-height
          />
        </div>

        <footer
          class="flex flex-none items-center justify-end gap-8 b-t-1-muted px-16 py-10"
        >
          <a-button @click="open = false">取消</a-button>
          <a-button
            v-if="isPresetSelected"
            :type="isCreating ? 'primary' : 'default'"
            :disabled="selectedColumns.length === 0"
            @click="handleSavePreset"
          >
            保存预设
          </a-button>
          <a-button
            v-if="!isCreating"
            type="primary"
            :disabled="selectedColumns.length === 0"
            @click="handleExport"
          >
            导出
          </a-button>
        </footer>
      </section>
    </div>
  </a-modal>
</template>

<script lang="ts" setup>
import { useId } from 'vue'
import { message } from 'antdv-next'
import { Icon } from '@/components/icon'
import { useContext } from '@/components/table-plus/src/context'
import { useExportPresets } from '@/components/table-plus/src/hooks/use-export-presets'
import ColumnPicker from '../column-picker.vue'
import PresetSidebar from '../preset-sidebar.vue'
import type {
  TablePlusExportFormat,
  TablePlusExportPreset,
  TablePlusExportTemplate,
} from '@/components/table-plus/src/types'

const DEFAULT_FILENAME = '数据导出'
const DEFAULT_FORMAT: TablePlusExportFormat = 'xlsx'
const DEFAULT_TEMPLATE: TablePlusExportTemplate = 'default'

const FORMAT_OPTIONS: { label: string; value: TablePlusExportFormat }[] = [
  { label: 'Excel (.xlsx)', value: 'xlsx' },
  { label: 'CSV (.csv)', value: 'csv' },
  { label: 'JSON (.json)', value: 'json' },
]

const TEMPLATE_OPTIONS: { label: string; value: TablePlusExportTemplate }[] = [
  { label: '默认模板', value: 'default' },
  { label: '仅当前页', value: 'current' },
  { label: '自定义模板', value: 'custom' },
]

const { id, columnMetas } = useContext()

const open = defineModel<boolean>('open', { required: true })

const nameInputId = useId()
const nameInputRef = useTemplateRef<{ focus?: () => void }>('nameInputRef')

const selectedName = shallowRef<string>()
const isCreating = shallowRef(false)
const presetName = shallowRef('')
const isDefault = shallowRef(false)
const isPublic = shallowRef(false)

const selectedColumns = ref<string[]>([])
const format = shallowRef<TablePlusExportFormat>(DEFAULT_FORMAT)
const filename = shallowRef(DEFAULT_FILENAME)
const template = shallowRef<TablePlusExportTemplate>(DEFAULT_TEMPLATE)

const columnKeys = computed(() => columnMetas.value.map((column) => column.key))
const knownColumnKeys = computed(() => new Set(columnKeys.value))

const { presets, savePreset, removePreset, reorderPresets } = useExportPresets({
  id,
  columnKeys,
})

const selectedPreset = computed(() =>
  selectedName.value
    ? presets.value.find((item) => item.name === selectedName.value)
    : undefined
)

const isPresetSelected = computed(() =>
  Boolean(isCreating.value || selectedPreset.value)
)

const isCustomExport = computed(() => !isCreating.value && !selectedName.value)

const pickerKey = computed(() =>
  isCreating.value ? '__new__' : (selectedName.value ?? '__custom__')
)

const takenNames = computed(() =>
  presets.value
    .filter(
      (item) => isCreating.value || item.name !== selectedPreset.value?.name
    )
    .map((item) => item.name)
)

function applyExportFields(preset?: TablePlusExportPreset) {
  presetName.value = preset?.name ?? ''
  isDefault.value = preset?.isDefault ?? false
  isPublic.value = preset?.isPublic ?? false
  format.value = preset?.format ?? DEFAULT_FORMAT
  filename.value = preset?.filename ?? DEFAULT_FILENAME
  template.value = preset?.template ?? DEFAULT_TEMPLATE

  const validColumns = preset
    ? preset.columns.filter((key) => knownColumnKeys.value.has(key))
    : []
  selectedColumns.value = validColumns.length
    ? validColumns
    : [...columnKeys.value]
}

function selectCustomExport() {
  if (!isCreating.value && !selectedName.value) return

  isCreating.value = false
  selectedName.value = undefined
  applyExportFields(undefined)
}

function selectPreset(name: string) {
  if (!isCreating.value && selectedName.value === name) return

  const target = presets.value.find((item) => item.name === name)
  if (!target) return

  isCreating.value = false
  selectedName.value = target.name
  applyExportFields(target)
}

function startCreate() {
  isCreating.value = true
  selectedName.value = undefined
  presetName.value = ''
  isDefault.value = false
  isPublic.value = false
  if (!selectedColumns.value.length) {
    selectedColumns.value = [...columnKeys.value]
  }
  nextTick(() => {
    nameInputRef.value?.focus?.()
  })
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return

    isCreating.value = false
    const defaultPreset = presets.value.find((item) => item.isDefault)
    if (defaultPreset) {
      selectedName.value = defaultPreset.name
      applyExportFields(defaultPreset)
    } else {
      selectedName.value = undefined
      applyExportFields(undefined)
    }
  },
  { immediate: true }
)

function handleSavePreset() {
  const nextName = presetName.value.trim()
  if (!nextName) {
    message.warning('请输入预设名称')
    return
  }

  const validColumns = selectedColumns.value.filter((key) =>
    knownColumnKeys.value.has(key)
  )
  if (!validColumns.length) {
    message.warning('请至少选择一列')
    return
  }
  if (takenNames.value.includes(nextName)) {
    message.warning(`预设「${nextName}」已存在`)
    return
  }

  const normalizedFilename = filename.value.trim() || DEFAULT_FILENAME
  const originalName = isCreating.value ? undefined : selectedPreset.value?.name
  const saved = savePreset(
    {
      name: nextName,
      columns: validColumns,
      format: format.value,
      filename: normalizedFilename,
      template: template.value,
      isDefault: isDefault.value,
      isPublic: isPublic.value,
    },
    originalName
  )

  isCreating.value = false
  selectedName.value = saved.name
  applyExportFields(saved)

  message.success(
    originalName ? `预设「${saved.name}」已更新` : `预设「${saved.name}」已保存`
  )
}

function handleDeletePreset(name: string) {
  removePreset(name)
  message.success(`预设「${name}」已删除`)

  if (!isCreating.value && selectedName.value === name) {
    selectedName.value = undefined
    applyExportFields(undefined)
  }
}

function handleExport() {
  open.value = false
}
</script>

<style scoped lang="less">
.custom-export-item {
  display: flex;
  gap: 8px;
  align-items: center;
  min-height: 36px;
  padding: 6px 10px;
  color: rgb(var(--w-text-regular));
  cursor: pointer;
  user-select: none;
  border-radius: 6px;
  transition:
    color 0.15s,
    background-color 0.15s;

  &:hover {
    color: rgb(var(--w-text-main));
    background-color: rgb(var(--w-bg-hover));
  }

  &.is-active {
    font-weight: 500;
    color: rgb(var(--w-color-primary));
    background-color: rgb(var(--w-color-primary) / 10%);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 24%);
  }
}
</style>
