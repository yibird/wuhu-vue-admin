import { computed, ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import type {
  TablePlusExportFormat,
  TablePlusExportPreset,
  TablePlusExportTemplate,
} from '../types'

const EXPORT_PRESET_STORAGE_PREFIX = 'wuhu-vue-admin:table-plus:export-presets:'

const VALID_FORMATS = new Set<TablePlusExportFormat>(['xlsx', 'csv', 'json'])
const VALID_TEMPLATES = new Set<TablePlusExportTemplate>([
  'default',
  'current',
  'custom',
])

interface UseExportPresetsOptions {
  /**
   * @desc 表格唯一标识，用于定位导出预设存储
   */
  id: MaybeRefOrGetter<string | undefined>

  /**
   * @desc 当前全部列 key，未提供 id 时用于推导存储键
   */
  columnKeys: MaybeRefOrGetter<string[]>
}

function normalizePreset(
  preset: Partial<TablePlusExportPreset> & { name: string }
): TablePlusExportPreset {
  const columns = Array.isArray(preset.columns)
    ? [...new Set(preset.columns.filter((key) => typeof key === 'string'))]
    : []
  const format =
    preset.format && VALID_FORMATS.has(preset.format) ? preset.format : 'xlsx'
  const template =
    preset.template && VALID_TEMPLATES.has(preset.template)
      ? preset.template
      : 'default'
  const filename =
    typeof preset.filename === 'string' && preset.filename.trim()
      ? preset.filename.trim()
      : '数据导出'

  return {
    name: preset.name,
    columns,
    format,
    filename,
    template,
    isDefault: Boolean(preset.isDefault),
    isPublic: Boolean(preset.isPublic),
  }
}

/**
 * 导出预设的数据管理与持久化
 *
 * 只负责预设列表与选中态，不直接执行导出动作。
 */
export function useExportPresets(options: UseExportPresetsOptions) {
  const presets = ref<TablePlusExportPreset[]>([])
  const activeName = ref<string>()

  function getPresetStorageKey(id: string | undefined, columnKeys: string[]) {
    const scope = id ?? [...columnKeys].sort().join('|')
    return `${EXPORT_PRESET_STORAGE_PREFIX}${scope}`
  }

  function readPresets(key: string): TablePlusExportPreset[] {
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
        (item): item is TablePlusExportPreset =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as TablePlusExportPreset).name === 'string'
      )
      .map((item) => normalizePreset(item))
  }

  function writePresets(key: string, nextPresets: TablePlusExportPreset[]) {
    localStorage.setItem(key, JSON.stringify(nextPresets))
  }

  const storageKey = computed(() =>
    getPresetStorageKey(toValue(options.id), toValue(options.columnKeys))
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
   * 保存导出预设，originalName 存在时覆盖原预设（支持重命名）
   *
   * 默认预设全局唯一，保存为默认时会清除其它预设的默认标记。
   */
  function savePreset(preset: TablePlusExportPreset, originalName?: string) {
    const normalized = normalizePreset(preset)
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
      .filter((preset): preset is TablePlusExportPreset => Boolean(preset))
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
