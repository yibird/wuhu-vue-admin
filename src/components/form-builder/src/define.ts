import type { ComponentType, FormBuilderItem } from './types'

/**
 * 定义表单项
 *
 * 保留 component.type 的字面量类型,使 props 推断为对应组件的属性:
 * 内置类型映射到 Antdv Props,未知类型降级为 Record<string, unknown>。
 */
export function defineFormBuilderItem<const T extends ComponentType>(
  item: FormBuilderItem<T>
): FormBuilderItem {
  return item
}
