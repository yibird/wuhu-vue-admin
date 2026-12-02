import { shallowRef } from 'vue'
import { COMPONENTS } from './constant'
import type { Component } from 'vue'
import type { FormBuilderControl } from './constant'
import type { ComponentType, FormBuilderBuiltinComponentType } from './types'

const customComponents = shallowRef<Record<string, FormBuilderControl>>({})

/**
 * 注册自定义表单控件
 *
 * 自定义控件需遵循 `value` / `update:value` 绑定契约;
 * 重复注册同一类型会覆盖之前的实现。
 *
 * @param type 组件类型,对应 schema 中的 component.type
 * @param component 组件实现
 */
export function registerComponent(type: string, component: Component) {
  customComponents.value = {
    ...customComponents.value,
    [type]: { component },
  }
}

/**
 * 获取已注册的表单控件
 *
 * @param type 组件类型
 */
export function getFormBuilderControl(type: ComponentType) {
  return (
    customComponents.value[type] ??
    COMPONENTS[type as FormBuilderBuiltinComponentType]
  )
}
