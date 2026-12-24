<template>
  <div class="w-320">
    <div class="b-b-1-muted p-12">
      <div class="flex items-center justify-between gap-8">
        <a-select
          v-model:value="draftPresetName"
          placeholder="选择预设"
          allow-clear
          show-search
          option-filter-prop="label"
          :options="presetOptions"
          class="min-w-0 flex-1"
          @change="selectPreset"
          @dropdown-visible-change="selectOpen = $event"
        />
        <a-button class="shrink-0" @click="openPresetManager">
          <template #icon>
            <Icon name="i-lucide:sliders-horizontal" :size="14" />
          </template>
          配置
        </a-button>
      </div>
    </div>

    <ColumnList
      :items="draftItems"
      @toggle="toggleDraftColumn"
      @toggle-fixed="toggleDraftFixed"
      @reorder="reorderDraftColumns"
    />

    <footer class="flex items-center justify-end gap-8 b-t-1-muted px-12 py-10">
      <a-button size="small" @click="handleReset">重置</a-button>
      <a-button size="small" type="primary" @click="handleSave">确认</a-button>
    </footer>

    <Preset
      v-model:open="presetOpen"
      :columns="columnMetas"
      :presets="presets"
      :active-name="draftPresetName"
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
import { useColumnPresets } from '@/components/table-plus/src/hooks/use-column-presets'
import ColumnList from './column-list.vue'
import Preset from './preset.vue'
import type {
  TablePlusColumnFixed,
  TablePlusColumnSettingItem,
} from '@/components/table-plus/src/types'

const props = defineProps<{
  /**
   * @desc 外层列设置浮层是否打开，打开时重新同步当前表格列草稿
   */
  open: boolean
}>()

const emit = defineEmits<{
  /**
   * @desc 关闭外层列设置浮层
   */
  close: []
}>()

const {
  id,
  columnItems,
  defaultColumnItems,
  columnMetas,
  applyColumnSettings,
} = useContext()

const { presets, activeName, savePreset, removePreset, reorderPresets } =
  useColumnPresets({
    id,
    columnKeys: computed(() => columnItems.value.map((item) => item.key)),
  })

const draftItems = ref<TablePlusColumnSettingItem[]>([])
const draftPresetName = shallowRef<string>()
const presetOpen = shallowRef(false)
const selectOpen = shallowRef(false)

/**
 * 面板内是否有浮层(预设下拉、预设配置弹窗)处于打开状态
 *
 * 这些浮层都渲染在 body 上,点击它们会被外层浮层判定为外部点击,
 * 需要由父级据此拦截关闭,否则操作完浮层面板会一起消失。
 */
const overlayOpen = defineModel<boolean>('overlayOpen', { required: true })

watch([presetOpen, selectOpen], ([preset, select]) => {
  overlayOpen.value = preset || select
})

function syncDraftFromTable() {
  draftItems.value = columnItems.value.map((item) => ({ ...item }))
  draftPresetName.value = activeName.value
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) syncDraftFromTable()
  },
  { immediate: true }
)

watch(columnItems, () => {
  if (!props.open) syncDraftFromTable()
})

const presetOptions = computed(() =>
  presets.value.map((preset) => ({
    label: preset.name,
    value: preset.name,
  }))
)

function buildItemsFromPresetKeys(
  keys: string[]
): TablePlusColumnSettingItem[] {
  const itemMap = new Map(
    defaultColumnItems.value.map((item) => [item.key, item])
  )
  const visibleKeys = keys.filter((key) => itemMap.has(key))
  if (!visibleKeys.length) {
    return defaultColumnItems.value.map((item) => ({ ...item }))
  }

  const visibleSet = new Set(visibleKeys)
  const orderedVisible = visibleKeys.map((key) => ({
    ...itemMap.get(key)!,
    visible: true,
  }))
  const orderedHidden = defaultColumnItems.value
    .filter((item) => !visibleSet.has(item.key))
    .map((item) => ({ ...item, visible: false }))

  return [...orderedVisible, ...orderedHidden]
}

function selectPreset(name?: unknown) {
  if (typeof name !== 'string' || !name) {
    draftPresetName.value = undefined
    return
  }

  const preset = presets.value.find((item) => item.name === name)
  if (!preset) return

  draftPresetName.value = name
  draftItems.value = buildItemsFromPresetKeys(preset.keys)
}

function toggleDraftColumn(key: string) {
  const visibleCount = draftItems.value.filter((item) => item.visible).length
  const target = draftItems.value.find((item) => item.key === key)
  if (!target) return
  if (target.visible && visibleCount <= 1) return

  draftItems.value = draftItems.value.map((item) =>
    item.key === key ? { ...item, visible: !item.visible } : item
  )
  draftPresetName.value = undefined
}

function toggleDraftFixed(key: string, side: TablePlusColumnFixed) {
  draftItems.value = draftItems.value.map((item) =>
    item.key === key
      ? { ...item, fixed: item.fixed === side ? undefined : side }
      : item
  )
  draftPresetName.value = undefined
}

function reorderDraftColumns(keys: string[]) {
  const itemMap = new Map(draftItems.value.map((item) => [item.key, item]))
  const next = keys
    .map((key) => itemMap.get(key))
    .filter((item): item is TablePlusColumnSettingItem => Boolean(item))

  for (const item of draftItems.value) {
    if (!next.some((entry) => entry.key === item.key)) {
      next.push(item)
    }
  }
  draftItems.value = next
  draftPresetName.value = undefined
}

function handleReset() {
  draftItems.value = defaultColumnItems.value.map((item) => ({ ...item }))
  draftPresetName.value = undefined
}

function handleSave() {
  applyColumnSettings(draftItems.value)
  activeName.value = draftPresetName.value
  emit('close')
}

function openPresetManager() {
  presetOpen.value = true
}

/**
 * 保存预设,originalName 存在时覆盖原预设
 */
function onSavePreset(payload: {
  name: string
  keys: string[]
  isDefault: boolean
  isPublic: boolean
  originalName?: string
}) {
  const preset = savePreset(
    {
      name: payload.name,
      keys: payload.keys,
      isDefault: payload.isDefault,
      isPublic: payload.isPublic,
    },
    payload.originalName
  )

  if (payload.originalName && draftPresetName.value === payload.originalName) {
    draftPresetName.value = preset.name
    draftItems.value = buildItemsFromPresetKeys(preset.keys)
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
</script>
