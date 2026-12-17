import type { VNodeChild } from 'vue'
import type { TableColumnType, TableProps, TableRowSelection } from 'antdv-next'

export interface TablePlusColumn<
  T extends Record<string, unknown>,
> extends TableColumnType<T> {
  /**
   * @desc 是否显示该列
   * @default true
   */
  show?: boolean

  /**
   * @desc 是否参与高级筛选（默认有 dataIndex 的列开启）
   */
  filterable?: boolean

  /**
   * @desc 高级筛选控件类型（未指定时自动按列配置与数据推断）
   */
  filterType?: TablePlusFilterFieldType

  /**
   * @desc 高级筛选选项列表（filterType 为 select 时使用）
   */
  filterOptions?: TablePlusFilterOption[]
}

export type TablePlusSize = 'small' | 'medium' | 'middle' | 'large'

export type TablePlusPaginationPlacement =
  | 'bottomStart'
  | 'bottomCenter'
  | 'bottomEnd'

export type TablePlusFilterFieldType = 'text' | 'number' | 'select' | 'date'

export type TablePlusFilterLogic = 'and' | 'or'

export type TablePlusFilterOperator =
  | 'eq'
  | 'neq'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'notIn'
  | 'empty'
  | 'notEmpty'

export interface TablePlusFilterOption {
  /**
   * @desc 选项显示名称
   */
  label: string

  /**
   * @desc 选项实际值
   */
  value: string | number
}

export interface TablePlusFilterFieldMeta {
  /**
   * @desc 列唯一标识
   */
  key: string

  /**
   * @desc 列显示名称
   */
  label: string

  /**
   * @desc 列数据取值路径
   */
  dataIndex: TableColumnType['dataIndex']

  /**
   * @desc 筛选控件类型
   */
  type: TablePlusFilterFieldType

  /**
   * @desc 选项列表（type 为 select 时使用）
   */
  options?: TablePlusFilterOption[]
}

export interface TablePlusFilterCondition {
  /**
   * @desc 筛选条件唯一标识
   */
  id: string

  /**
   * @desc 筛选字段 key
   */
  field?: string

  /**
   * @desc 筛选操作符
   */
  operator?: TablePlusFilterOperator

  /**
   * @desc 筛选值
   */
  value?: string | number | Array<string | number>

  /**
   * @desc 是否钉选到表格顶部快捷筛选栏
   * @default false
   */
  pinned?: boolean
}

export interface TablePlusFilterState {
  /**
   * @desc 多条件组合逻辑
   * @default 'and'
   */
  logic: TablePlusFilterLogic

  /**
   * @desc 生效的筛选条件列表
   */
  conditions: TablePlusFilterCondition[]
}

export interface TablePlusFilterPreset {
  /**
   * @desc 预设名称，同一表格内唯一
   */
  name: string

  /**
   * @desc 多条件组合逻辑
   */
  logic: TablePlusFilterLogic

  /**
   * @desc 预设包含的筛选条件列表
   */
  conditions: TablePlusFilterCondition[]

  /**
   * @desc 是否为默认预设，表格初始化时自动应用
   * @default false
   */
  isDefault: boolean

  /**
   * @desc 是否公开，公开后其他成员可见并使用
   * @default false
   */
  isPublic: boolean
}

export interface TablePlusColumnMeta {
  /**
   * @desc 列的稳定标识
   */
  key: string

  /**
   * @desc 列显示名称
   */
  label: string
}

export interface TablePlusColumnSettingItem extends TablePlusColumnMeta {
  /**
   * @desc 当前列是否显示
   */
  visible: boolean
}

export interface TablePlusColumnPreset {
  /**
   * @desc 预设名称,同一表格内唯一
   */
  name: string

  /**
   * @desc 预设包含的列 key,顺序即展示顺序
   */
  keys: string[]

  /**
   * @desc 是否为默认预设,表格初始化时自动应用
   * @default false
   */
  isDefault: boolean

  /**
   * @desc 是否公开，公开后其他成员可见并使用
   * @default false
   */
  isPublic: boolean
}

export interface TablePlusProps<T extends Record<string, unknown>> {
  /**
   * @desc 表格唯一标识,用于列预设等本地配置
   */
  id?: string

  /**
   * @desc 表格列配置
   */
  columns: TablePlusColumn<T>[]

  /**
   * @desc 表格数据
   * @default []
   */
  dataSource?: T[]

  /**
   * @desc 表格加载状态
   * @default false
   */
  loading?: boolean

  /**
   * @desc 行数据唯一键
   */
  rowKey?: TableProps<T>['rowKey']

  /**
   * @desc 行选择配置
   */
  rowSelection?: TableRowSelection<T>

  /**
   * @desc 分页配置,传 false 关闭分页
   */
  pagination?: TableProps<T>['pagination']

  /**
   * @desc 表格尺寸
   * @default 'middle'
   */
  size?: TableProps<T>['size']

  /**
   * @desc 是否显示边框
   * @default false
   */
  bordered?: boolean

  /**
   * @desc 是否显示斑马纹
   * @default false
   */
  striped?: boolean

  /**
   * @desc 表格滚动配置
   */
  scroll?: TableProps<T>['scroll']

  /**
   * @desc 是否显示序号列
   * @default true
   */
  indexCol?: boolean

  /**
   * @desc 是否显示选择列
   * @default true
   */
  selectionCol?: boolean

  /**
   * @desc 标题
   */
  title?: string

  /**
   * @desc 标题下方的说明
   */
  description?: string

  /**
   * @desc 是否显示表格设置按钮
   * @default true
   */
  showSetting?: boolean

  /**
   * @desc 是否显示刷新按钮
   * @default true
   */
  showRefresh?: boolean

  /**
   * @desc 是否显示列设置按钮
   * @default true
   */
  showColumnSetting?: boolean

  /**
   * @desc 是否显示高级筛选按钮
   * @default true
   */
  showFilter?: boolean

  /**
   * @desc 是否由组件内置执行前端筛选（服务端筛选时传 false 并监听 filterChange）
   * @default true
   */
  clientFilter?: boolean

  /**
   * @desc 是否显示导出按钮
   * @default true
   */
  showExport?: boolean

  /**
   * @desc 是否显示全屏按钮
   * @default true
   */
  showFullscreen?: boolean
}

export interface TablePlusEmits {
  /**
   * @desc 点击刷新按钮
   */
  (e: 'refresh'): void

  /**
   * @desc 高级筛选条件变更
   */
  (e: 'filterChange', payload: TablePlusFilterState): void
}

export interface TablePlusSlots<T extends Record<string, unknown>> {
  /**
   * @desc 头部左侧内容,提供后覆盖默认标题
   */
  headerLeft?: () => VNodeChild

  /**
   * @desc 头部右侧内容
   */
  headerRight?: () => VNodeChild

  /**
   * @desc 自定义单元格
   */
  bodyCell?: (props: {
    /**
     * @desc 当前列配置
     */
    column: TablePlusColumn<T>
    /**
     * @desc 当前行数据
     */
    record: T
    /**
     * @desc 当前行下标
     */
    index: number
    /**
     * @desc 当前单元格文本
     */
    text: unknown
  }) => VNodeChild

  /**
   * @desc 空数据展示
   */
  emptyText?: () => VNodeChild
}
