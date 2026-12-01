import {
  type FormProps,
  type FormItemProps,
  type FormInstance,
  type ColProps,
  type RowProps,
} from 'antdv-next'
import type { COMPONENTS } from './constant'

export type ComponentType = keyof typeof COMPONENTS

export interface FormBuilderComponent {
  /**
   * 组件类型
   */
  type: ComponentType
  /**
   * 组件属性
   */
  props?: Record<string, unknown>
}

export interface FormBuilderItem extends FormItemProps {
  /**
   * 组件配置
   */
  component?: FormBuilderComponent
  /**
   * 栅格配置
   */
  grid?: ColProps
}

export interface FormBuilderExpandable {
  /**
   * 是否展开
   */
  expanded?: boolean
  /**
   * 默认显示的表单项数量
   */
  collapsedCount?: number
  /**
   * 默认是否展开
   */
  defaultExpanded?: boolean
}

export interface FormBuilderProps extends FormProps {
  /**
   * 表单项
   */
  items?: FormBuilderItem[]
  /**
   * 栅格配置
   */
  grid?: RowProps | false
  /**
   * 展开配置,仅在开启栅格布局时生效
   */
  expanded?: FormBuilderExpandable
}

/**
 * 表单实例
 */
export interface FormBuilderInstance<Values = any> {
  /**
   * 获取表单实例
   */
  getForm(): FormInstance<Values> | undefined

  /**
   * 根据表单项名称获取表单项组件
   */
  getComponent: (name: string) => FormBuilderComponent | undefined
  /**
   * 根据表单项名称设置表单项组件
   */
  setComponent: (name: string, component: FormBuilderComponent) => void
  /**
   * 根据表单项名称获取表单项组件属性
   */
  getComponentProps: (name: string) => Record<string, unknown> | undefined
  /**
   * 根据表单项名称设置表单项组件属性
   */
  setComponentProps: (name: string, props: Record<string, unknown>) => void
}
