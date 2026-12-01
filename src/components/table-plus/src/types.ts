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
}

export type TablePlusSize = 'small' | 'medium' | 'middle' | 'large'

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
