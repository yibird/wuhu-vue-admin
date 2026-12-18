import { computed, ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import type { TablePlusColumnPreset } from '../types'

const PRESET_STORAGE_PREFIX = 'wuhu-vue-admin:table-plus:presets:'

interface UseColumnPresetsOptions {
  /**
   * @desc 表格唯一标识,用于定位预设存储
   */
  id: MaybeRefOrGetter<string | undefined>

  /**
   * @desc 当前全部列 key,未提供 id 时用于推导存储键
   */
  columnKeys: MaybeRefOrGetter<string[]>
}

/**
 * 列预设的数据管理与持久化
 *
 * 只负责预设列表与选中态,不触碰表格列;应用预设由调用方结合表格上下文完成。
 */
export function useColumnPresets(options: UseColumnPresetsOptions) {
  const presets = ref<TablePlusColumnPreset[]>([])
  const activeName = ref<string>()

  function getPresetStorageKey(id: string | undefined, columnKeys: string[]) {
    const scope = id ?? [...columnKeys].sort().join('|')
    return `${PRESET_STORAGE_PREFIX}${scope}`
  }

  function readPresets(key: string): TablePlusColumnPreset[] {
    let parsed: unknown
    try {
      const raw = localStorage.getItem(key)
      parsed = raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
    if (!Array.isArray(parsed)) return []
    return (parsed as TablePlusColumnPreset[]).map((preset) => ({
      ...preset,
      isDefault: Boolean(preset.isDefault),
      isPublic: Boolean(preset.isPublic),
    }))
  }

  function writePresets(key: string, presets: TablePlusColumnPreset[]) {
    localStorage.setItem(key, JSON.stringify(presets))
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
    // 默认预设在表格初始化时已应用,选中态需与之一致
    activeName.value = presets.value.find((preset) => preset.isDefault)?.name
  }

  function persist() {
    writePresets(storageKey.value, presets.value)
  }

  /**
   * 保存预设,originalName 存在时覆盖原预设(可同时重命名)
   *
   * 默认预设全局唯一,保存为默认时会清掉其它预设的默认标记。
   *
   * @param preset 待保存的预设
   * @param originalName 被编辑预设的原始名称,新建时为空
   * @returns 保存后的预设
   */
  function savePreset(preset: TablePlusColumnPreset, originalName?: string) {
    const saved = originalName
      ? presets.value.map((item) =>
          item.name === originalName ? preset : item
        )
      : [...presets.value, preset]

    presets.value = preset.isDefault
      ? saved.map((item) =>
          item.name === preset.name ? item : { ...item, isDefault: false }
        )
      : saved

    persist()
    if (originalName && activeName.value === originalName) {
      activeName.value = preset.name
    }
    return preset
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
      .filter((preset): preset is TablePlusColumnPreset => Boolean(preset))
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
