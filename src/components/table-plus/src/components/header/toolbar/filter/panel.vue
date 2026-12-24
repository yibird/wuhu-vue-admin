<template>
  <div class="w-600 max-w-[calc(100vw-32px)]">
    <header
      class="min-h-52 flex items-center justify-between gap-12 b-b-1-muted px-16 py-10"
    >
      <span class="text-sm text-main font-600">高级筛选</span>

      <div
        v-if="draftConditions.length > 1"
        class="flex items-center gap-8 text-sm text-secondary"
      >
        <span>满足</span>
        <a-select
          :value="draftLogic"
          :options="LOGIC_OPTIONS"
          class="w-110"
          @update:value="handleLogicChange"
          @open-change="setOverlayOpen('logic', $event)"
        />
      </div>
    </header>

    <div class="b-b-1-muted px-16 py-10">
      <div class="flex items-center justify-between gap-8">
        <a-select
          v-model:value="draftPresetName"
          placeholder="选择筛选预设"
          allow-clear
          show-search
          option-filter-prop="label"
          :options="presetOptions"
          class="min-w-0 flex-1"
          @change="selectPreset"
          @open-change="setOverlayOpen('preset-select', $event)"
        />
        <a-button class="shrink-0" @click="openPresetManager">
          <template #icon>
            <Icon name="i-lucide:sliders-horizontal" :size="14" />
          </template>
          配置
        </a-button>
      </div>
    </div>

    <div class="p-16">
      <ConditionList
        v-model="draftConditions"
        :fields="filterFields"
        @mutate="draftPresetName = undefined"
        @overlay-open-change="setOverlayOpen"
        @remove-row="clearRowOverlays"
        @press-enter="handleConfirm"
      />
    </div>

    <footer class="flex items-center justify-end gap-8 b-t-1-muted px-16 py-12">
      <a-button @click="handleCancel">取消</a-button>
      <a-button @click="handleReset">重置</a-button>
      <a-button type="primary" @click="handleConfirm">确认</a-button>
    </footer>

    <FilterPreset
      v-model:open="presetOpen"
      :fields="filterFields"
      :presets="presets"
      :active-name="draftPresetName"
      :current-conditions="draftConditions"
      :current-logic="draftLogic"
      @save="onSavePreset"
      @remove="onRemovePreset"
      @reorder="reorderPresets"
    />
  </div>
</template>

<script lang="ts" setup>
import { message } from 'antdv-next'
import { Icon } from '@/components/icon'
import { useContext } from '@/components/table-plus/src/context'
import {
  cloneFilterCondition,
  createEmptyFilterCondition,
  sanitizeFilterConditions,
} from '@/components/table-plus/src/filter'
import { useFilterPresets } from '@/components/table-plus/src/hooks/use-filter-presets'
import ConditionList from './condition-list.vue'
import FilterPreset from './preset.vue'
import type {
  TablePlusFilterCondition,
  TablePlusFilterLogic,
} from '@/components/table-plus/src/types'

const LOGIC_OPTIONS: { label: string; value: TablePlusFilterLogic }[] = [
  { label: '全部条件', value: 'and' },
  { label: '任一条件', value: 'or' },
]

const props = defineProps<{
  /**
   * @desc 外层高级筛选浮层是否打开，打开时同步当前已生效条件
   */
  open: boolean
}>()

const emit = defineEmits<{
  /**
   * @desc 关闭外层高级筛选浮层
   */
  close: []
}>()

const overlayOpen = defineModel<boolean>('overlayOpen', { required: true })

const {
  id,
  filterFields,
  filterConditions,
  filterLogic,
  applyFilters,
  resetFilters,
} = useContext()

const fieldKeys = computed(() => filterFields.value.map((field) => field.key))
const validFieldKeys = computed(() => new Set(fieldKeys.value))

const { presets, activeName, savePreset, removePreset, reorderPresets } =
  useFilterPresets({
    id,
    fieldKeys,
  })

const draftConditions = ref<TablePlusFilterCondition[]>([])
const draftLogic = shallowRef<TablePlusFilterLogic>('and')
const draftPresetName = shallowRef<string>()
const presetOpen = shallowRef(false)
const openOverlays = new Set<string>()

const presetOptions = computed(() =>
  presets.value.map((preset) => ({
    label: preset.name,
    value: preset.name,
  }))
)

function syncOverlayState() {
  overlayOpen.value = presetOpen.value || openOverlays.size > 0
}

watch(presetOpen, syncOverlayState)

function setOverlayOpen(key: string, open: boolean) {
  if (open) {
    openOverlays.add(key)
  } else {
    openOverlays.delete(key)
  }
  syncOverlayState()
}

function clearRowOverlays(rowId: string) {
  for (const key of openOverlays) {
    if (key.startsWith(`${rowId}:`)) openOverlays.delete(key)
  }
  syncOverlayState()
}

function syncDraftFromTable() {
  draftConditions.value =
    filterConditions.value.length > 0
      ? filterConditions.value.map(cloneFilterCondition)
      : [createEmptyFilterCondition()]
  draftLogic.value = filterLogic.value
  draftPresetName.value = activeName.value
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      syncDraftFromTable()
    } else {
      openOverlays.clear()
      syncOverlayState()
    }
  },
  { immediate: true }
)

watch(filterConditions, (next) => {
  if (next.length === 0) {
    activeName.value = undefined
    if (!props.open) draftPresetName.value = undefined
  }
})

function handleLogicChange(next: unknown) {
  if (next === 'and' || next === 'or') {
    draftLogic.value = next
    draftPresetName.value = undefined
  }
}

function selectPreset(name?: unknown) {
  if (typeof name !== 'string' || !name) {
    draftPresetName.value = undefined
    return
  }

  const preset = presets.value.find((item) => item.name === name)
  if (!preset) return

  draftPresetName.value = name
  draftLogic.value = preset.logic
  const sanitized = sanitizeFilterConditions(
    preset.conditions,
    validFieldKeys.value
  )
  draftConditions.value =
    sanitized.length > 0 ? sanitized : [createEmptyFilterCondition()]
}

function openPresetManager() {
  presetOpen.value = true
}

function onSavePreset(payload: {
  name: string
  logic: TablePlusFilterLogic
  conditions: TablePlusFilterCondition[]
  isDefault: boolean
  isPublic: boolean
  originalName?: string
}) {
  const preset = savePreset(
    {
      name: payload.name,
      logic: payload.logic,
      conditions: payload.conditions,
      isDefault: payload.isDefault,
      isPublic: payload.isPublic,
    },
    payload.originalName
  )

  if (payload.originalName && draftPresetName.value === payload.originalName) {
    draftPresetName.value = preset.name
    draftLogic.value = preset.logic
    const sanitized = sanitizeFilterConditions(
      preset.conditions,
      validFieldKeys.value
    )
    draftConditions.value =
      sanitized.length > 0 ? sanitized : [createEmptyFilterCondition()]
  }

  message.success(
    payload.originalName
      ? `预设「${preset.name}」已更新`
      : `预设「${preset.name}」已保存`
  )
}

function onRemovePreset(name: string) {
  removePreset(name)
  if (draftPresetName.value === name) {
    draftPresetName.value = undefined
  }
  message.success(`预设「${name}」已删除`)
}

function handleCancel() {
  emit('close')
}

function handleReset() {
  draftConditions.value = [createEmptyFilterCondition()]
  draftLogic.value = 'and'
  draftPresetName.value = undefined
  activeName.value = undefined
  resetFilters()
}

function handleConfirm() {
  applyFilters(draftConditions.value, draftLogic.value)
  activeName.value = draftPresetName.value
  emit('close')
}
</script>
