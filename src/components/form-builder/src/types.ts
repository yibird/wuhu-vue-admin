import type {
  AutoCompleteProps,
  CascaderProps,
  CheckboxGroupProps,
  CheckboxProps,
  ColProps,
  ColorPickerProps,
  DatePickerProps,
  FormInstance,
  FormItemProps,
  FormProps,
  InputNumberProps,
  InputPasswordProps,
  InputProps,
  InputSearchProps,
  MentionsProps,
  RadioGroupProps,
  RadioProps,
  RangePickerProps,
  RateProps,
  RowProps,
  SegmentedProps,
  SelectProps,
  SliderProps,
  SwitchProps,
  TextAreaProps,
  TimePickerProps,
  TimeRangePickerProps,
  TreeSelectProps,
  UploadProps,
} from 'antdv-next'
import type { COMPONENTS } from './constant'

/**
 * 内置组件类型
 */
export type FormBuilderBuiltinComponentType = keyof typeof COMPONENTS

/**
 * 表单控件类型
 *
 * 内置类型可获得完整提示,自定义类型需先通过 registerComponent 注册。
 */
export type ComponentType = FormBuilderBuiltinComponentType | (string & {})

/**
 * 内置控件属性映射
 */
export interface FormBuilderBuiltinProps {
  input: InputProps
  textarea: TextAreaProps
  password: InputPasswordProps
  inputSearch: InputSearchProps
  inputNumber: InputNumberProps
  autoComplete: AutoCompleteProps
  select: SelectProps
  cascader: CascaderProps
  treeSelect: TreeSelectProps
  date: DatePickerProps
  datePicker: DatePickerProps
  dateRange: RangePickerProps
  time: TimePickerProps
  timeRange: TimeRangePickerProps
  checkbox: CheckboxProps
  checkboxGroup: CheckboxGroupProps
  radio: RadioProps
  radioGroup: RadioGroupProps
  switch: SwitchProps
  slider: SliderProps
  rate: RateProps
  mentions: MentionsProps
  segmented: SegmentedProps
  colorPicker: ColorPickerProps
  upload: UploadProps
}

/**
 * 组件通用属性
 *
 * Antdv Props 不包含 class/style 等原生属性,这里补充常用透传属性。
 */
export interface FormBuilderCommonAttrs {
  class?: unknown
  style?: unknown
  id?: string
  [key: `data-${string}`]: unknown
  [key: `aria-${string}`]: unknown
}

/**
 * 组件属性类型
 *
 * 内置类型映射到对应的 Antdv Props,未知类型降级为 Record。
 */
export type FormBuilderComponentProps<T extends ComponentType> =
  (T extends FormBuilderBuiltinComponentType
    ? FormBuilderBuiltinProps[T]
    : Record<string, unknown>) &
    FormBuilderCommonAttrs

export interface FormBuilderComponent<T extends ComponentType = string & {}> {
  /**
   * @desc 组件类型
   */
  type: T

  /**
   * @desc 组件属性
   */
  props?: FormBuilderComponentProps<T>
}

export interface FormBuilderItem<
  T extends ComponentType = string & {},
> extends FormItemProps {
  /**
   * @desc 组件配置
   */
  component?: FormBuilderComponent<T>

  /**
   * @desc 自定义字段插槽标识,对应 `field-<slot>` 命名插槽
   *
   * 插槽存在时替换控件主体,仍保留 a-form-item 的 label、rules 与栅格能力;
   * 未提供对应插槽时回退到 component。
   */
  slot?: string

  /**
   * @desc 栅格配置
   */
  grid?: ColProps
}

/**
 * 字段内容插槽作用域
 */
export interface FormBuilderFieldSlotScope {
  /**
   * @desc 当前表单项配置
   */
  item: FormBuilderItem

  /**
   * @desc 当前字段值
   */
  value: unknown

  /**
   * @desc 字段序号
   */
  index: number

  /**
   * @desc 写入字段值
   */
  setValue: (value: unknown) => void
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
