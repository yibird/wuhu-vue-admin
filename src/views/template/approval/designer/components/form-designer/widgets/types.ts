import type { Component } from 'vue'
import type {
  ApprovalFormFieldType,
  FormGridSpan,
  FormLayoutConfig,
  FormNodeSchema,
  FormValidationPreset,
} from '@/components/approval-designer'

/**
 * 控件大类：数据字段 / 容器 / 纯展示
 */
export type WidgetCategory = 'field' | 'container' | 'display'

/**
 * 控件渲染模式：设计态画布 / 交互运行预览态
 */
export type WidgetRenderMode = 'design' | 'preview'

/**
 * 控件能力声明，驱动属性检查器与表单引擎按需展示配置项
 */
export interface WidgetCapabilities {
  /**
   * @desc 是否支持占位提示文案
   */
  placeholder?: boolean
  /**
   * @desc 是否支持清空开关
   */
  clearable?: boolean
  /**
   * @desc 是否支持多选
   */
  multiple?: boolean
  /**
   * @desc 是否支持选项列表编辑
   */
  options?: boolean
  /**
   * @desc 选项编辑器的格式提示文案
   */
  optionsHint?: string
  /**
   * @desc 是否支持数值区间（min / max / step / precision）
   */
  numeric?: boolean
  /**
   * @desc 是否支持文本长度校验与字数统计
   */
  textLength?: boolean
  /**
   * @desc 是否支持格式校验预设（邮箱/手机/正则等）
   */
  pattern?: boolean
  /**
   * @desc 是否支持文件上传限制配置
   */
  upload?: boolean
  /**
   * @desc 是否支持包含子节点（分组/明细子表）
   */
  children?: boolean
  /**
   * @desc 是否支持在检查器中配置默认值
   */
  supportsDefaultValue?: boolean
  /**
   * @desc 是否支持在顶层/分组内配置自动计算公式
   */
  supportsFormula?: boolean
  /**
   * @desc 是否需要绑定数据字段名
   */
  hasDataBinding: boolean
  /**
   * @desc 是否允许作为明细子表列
   */
  allowedInSubform: boolean
}

/**
 * 表单控件元数据定义
 */
export interface FieldWidgetDefinition {
  /**
   * @desc 控件类型标识
   */
  type: ApprovalFormFieldType
  /**
   * @desc 中文展示名称
   */
  label: string
  /**
   * @desc Lucide 图标名
   */
  icon: string
  /**
   * @desc 控件大类
   */
  category: WidgetCategory
  /**
   * @desc 默认 24 栅格宽度
   */
  defaultSpan: FormGridSpan
  /**
   * @desc 默认 componentProps
   */
  defaultProps: Record<string, unknown>
  /**
   * @desc 默认值
   */
  defaultValue?: unknown
  /**
   * @desc 能力清单
   */
  capabilities: WidgetCapabilities
}

/**
 * 字段 / 展示控件渲染组件的统一 Props 契约
 */
export interface WidgetRenderProps {
  /**
   * @desc 渲染模式：design 为画布静态预览，preview 为可交互运行态
   */
  mode: WidgetRenderMode
  /**
   * @desc 节点 Schema
   */
  node: FormNodeSchema
  /**
   * @desc 控件尺寸
   */
  size: FormLayoutConfig['size']
  /**
   * @desc 运行态当前值（仅 preview 模式使用）
   */
  value?: unknown
  /**
   * @desc 运行态是否禁用或只读（仅 preview 模式使用）
   */
  disabled?: boolean
  /**
   * @desc 设计态是否正在行内编辑标题（用于 divider / alert 等自渲染标题组件）
   */
  isEditingLabel?: boolean
  /**
   * @desc 设计态行内标题编辑草稿值
   */
  draftLabel?: string
}

/**
 * 控件专属属性面板组件的统一 Props 契约
 */
export interface WidgetPropsPanelProps {
  /**
   * @desc 当前选中的节点 Schema
   */
  node: FormNodeSchema
}

/**
 * 独立控件插件模块定义（每个控件目录默认导出一个模块对象）
 */
export interface FormWidgetModule extends FieldWidgetDefinition {
  /**
   * @desc 字段 / 展示控件的统一动态渲染组件（同时支持 design 与 preview 模式）
   */
  render?: Component
  /**
   * @desc 容器控件的设计态渲染组件（section / subform）
   */
  designComponent?: Component
  /**
   * @desc 容器控件的交互预览态渲染组件（section / subform）
   */
  previewComponent?: Component
  /**
   * @desc 右侧属性检查器的专属配置面板组件（按需提供）
   */
  propsPanel?: Component
  /**
   * @desc 预览态「填入示例」生成该控件示例数据的工厂函数
   */
  createSampleValue?: (node: FormNodeSchema, rowIndex: number) => unknown
}

/**
 * 左侧组件面板条目（可基于基础控件叠加业务预设）
 */
export interface PaletteItem {
  /**
   * @desc 唯一标识
   */
  id: string
  /**
   * @desc 对应的控件类型
   */
  type: ApprovalFormFieldType
  /**
   * @desc 面板展示名称
   */
  label: string
  /**
   * @desc 图标名
   */
  icon: string
  /**
   * @desc 搜索关键词（含拼音缩写/英文）
   */
  keywords: string
  /**
   * @desc 覆盖默认栅格宽度
   */
  span?: FormGridSpan
  /**
   * @desc 覆盖默认 componentProps
   */
  componentProps?: Record<string, unknown>
  /**
   * @desc 预设校验规则
   */
  validationPreset?: FormValidationPreset
  /**
   * @desc 默认子节点工厂（用于分组/明细子表）
   */
  createChildren?: () => FormNodeSchema[]
}

/**
 * 左侧组件面板分组
 */
export interface PaletteGroup {
  /**
   * @desc 分组标识
   */
  key: string
  /**
   * @desc 分组标题
   */
  label: string
  /**
   * @desc 分组图标
   */
  icon: string
  /**
   * @desc 组件列表
   */
  items: PaletteItem[]
}

/**
 * 内置正则校验预设元信息
 */
export interface ValidationPresetMeta {
  /**
   * @desc 预设值
   */
  value: FormValidationPreset
  /**
   * @desc 展示名称
   */
  label: string
  /**
   * @desc 正则表达式
   */
  regex: RegExp
  /**
   * @desc 默认错误提示
   */
  message: string
}
