import { computed, ref, toValue, watch } from 'vue'
import { sanitizeFilterConditions } from '../filter'
import type { MaybeRefOrGetter } from 'vue'
import type { TablePlusFilterPreset } from '../types'

const FILTER_PRESET_STORAGE_PREFIX = 'wuhu-vue-admin:table-plus:filter-presets:'

interface UseFilterPresetsOptions {
  /**
   * @desc 表格唯一标识，用于定位筛选预设存储
   */
  id: MaybeRefOrGetter<string | undefined>

  /**
   * @desc 当前可筛选字段 key，未提供 id 时用于推导存储键
   */
  fieldKeys: MaybeRefOrGetter<string[]>
}

/**
 * 高级筛选预设的数据管理与持久化
 *
 * 只负责预设列表与选中态，不触碰表格筛选数据；应用预设由调用方结合表格上下文完成。
 */
export function useFilterPresets(options: UseFilterPresetsOptions) {
  const presets = ref<TablePlusFilterPreset[]>([])
  const activeName = ref<string>()

  function getPresetStorageKey(id: string | undefined, fieldKeys: string[]) {
    const scope = id ?? [...fieldKeys].sort().join('|')
    return `${FILTER_PRESET_STORAGE_PREFIX}${scope}`
  }

  function readPresets(key: string): TablePlusFilterPreset[] {
    let parsed: unknown
    try {
      const raw = localStorage.getItem(key)
      parsed = raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter(
        (item): item is TablePlusFilterPreset =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as TablePlusFilterPreset).name === 'string' &&
          Array.isArray((item as TablePlusFilterPreset).conditions)
      )
      .map((preset) => ({
        name: preset.name,
        logic: preset.logic === 'or' ? 'or' : 'and',
        conditions: sanitizeFilterConditions(preset.conditions),
        isDefault: Boolean(preset.isDefault),
        isPublic: Boolean(preset.isPublic),
      }))
  }

  function writePresets(key: string, nextPresets: TablePlusFilterPreset[]) {
    localStorage.setItem(key, JSON.stringify(nextPresets))
  }

  const storageKey = computed(() =>
    getPresetStorageKey(toValue(options.id), toValue(options.fieldKeys))
  )

  const activePreset = computed(() =>
    presets.value.find((preset) => preset.name === activeName.value)
  )

  watch(storageKey, load, { immediate: true })

  function load() {
    presets.value = readPresets(storageKey.value)
    activeName.value = presets.value.find((preset) => preset.isDefault)?.name
  }

  function persist() {
    writePresets(storageKey.value, presets.value)
  }

  /**
   * 保存筛选预设，originalName 存在时覆盖原预设（支持重命名）
   *
   * 默认预设全局唯一，保存为默认时会清除其它预设的默认标记。
   */
  function savePreset(preset: TablePlusFilterPreset, originalName?: string) {
    const normalized: TablePlusFilterPreset = {
      name: preset.name,
      logic: preset.logic === 'or' ? 'or' : 'and',
      conditions: sanitizeFilterConditions(preset.conditions),
      isDefault: Boolean(preset.isDefault),
      isPublic: Boolean(preset.isPublic),
    }

    const saved = originalName
      ? presets.value.map((item) =>
          item.name === originalName ? normalized : item
        )
      : [...presets.value, normalized]

    presets.value = normalized.isDefault
      ? saved.map((item) =>
          item.name === normalized.name ? item : { ...item, isDefault: false }
        )
      : saved

    persist()
    if (originalName && activeName.value === originalName) {
      activeName.value = normalized.name
    }
    return normalized
  }

  function removePreset(name: string) {
    presets.value = presets.value.filter((preset) => preset.name !== name)
    persist()

    if (activeName.value === name) {
      activeName.value = undefined
    }
  }

  function reorderPresets(names: string[]) {
    const map = new Map(presets.value.map((preset) => [preset.name, preset]))
    const next = names
      .map((name) => map.get(name))
      .filter((preset): preset is TablePlusFilterPreset => Boolean(preset))
    for (const preset of presets.value) {
      if (!next.some((item) => item.name === preset.name)) {
        next.push(preset)
      }
    }
    presets.value = next
    persist()
  }

  return {
    presets,
    activeName,
    activePreset,
    savePreset,
    removePreset,
    reorderPresets,
    getPresetStorageKey,
    readPresets,
    writePresets,
  }
}
