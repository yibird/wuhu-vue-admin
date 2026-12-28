import { computed, h, type ComputedRef } from 'vue'
import type { IconPickerGroup, IconPickerItem } from '@wuhu-vue-ui/icon-picker'
import Preview from '../components/preview.vue'
import { iconCategoryDefinitions } from '../data'
import type { IconSelectorOption } from '../types'

const categoryLabelMap = new Map(
  iconCategoryDefinitions.map((category) => [category.key, category.label])
)

export interface UseIconPickerGroupsReturn {
  groups: ComputedRef<IconPickerGroup[]>
  optionMap: ComputedRef<Map<string, IconSelectorOption>>
}

/**
 * 将本地图标选项转换为 `@wuhu-vue-ui/icon-picker` 所需的分组结构
 *
 * 每个图标仅归属一个分组，保证组件内部 `全部图标` 视图的计数与 VNode key 唯一；
 * 图标节点使用 `Preview` 走共享 SVG 精灵渲染，避免运行时动态类名缺少 UnoCSS 样式。
 */
export function useIconPickerGroups(
  filteredOptions: ComputedRef<IconSelectorOption[]>,
  iconSize: () => number
): UseIconPickerGroupsReturn {
  const optionMap = computed(() => {
    const map = new Map<string, IconSelectorOption>()
    for (const option of filteredOptions.value) {
      map.set(option.value, option)
    }
    return map
  })

  const groups = computed<IconPickerGroup[]>(() => {
    const size = iconSize()
    const bucketMap = new Map<string, IconPickerItem[]>()

    for (const option of filteredOptions.value) {
      const key = option.category ?? 'other'
      let bucket = bucketMap.get(key)
      if (!bucket) {
        bucket = []
        bucketMap.set(key, bucket)
      }
      bucket.push({
        key: option.value,
        label: option.label,
        icon: h(Preview, { name: option.value, size }),
      })
    }

    const result: IconPickerGroup[] = []

    for (const category of iconCategoryDefinitions) {
      const items = bucketMap.get(category.key)
      if (!items?.length) continue
      result.push({ key: category.key, label: category.label, items })
      bucketMap.delete(category.key)
    }

    for (const [key, items] of bucketMap) {
      result.push({
        key,
        label: categoryLabelMap.get(key) ?? key,
        items,
      })
    }

    return result
  })

  return {
    groups,
    optionMap,
  }
}
