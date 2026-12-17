import { inject, provide } from 'vue'
import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { TableColumnsType, TableProps } from 'antdv-next'
import type {
  TablePlusColumnMeta,
  TablePlusColumnSettingItem,
  TablePlusFilterCondition,
  TablePlusFilterFieldMeta,
  TablePlusFilterLogic,
  TablePlusPaginationPlacement,
  TablePlusSize,
} from './types'

type TablePlusRecord = Record<string, unknown>

export interface TablePlusContext {
  /**
   * @desc 表格唯一标识
   */
  id: ComputedRef<string | undefined>

  /**
   * @desc 表格标题
   */
  title: ComputedRef<string | undefined>

  /**
   * @desc 标题说明
   */
  description: ComputedRef<string | undefined>

  /**
   * @desc 表格加载状态
   */
  loading: ComputedRef<boolean>

  /**
   * @desc 是否显示表格设置
   */
  showSetting: ComputedRef<boolean>

  /**
   * @desc 是否显示刷新
   */
  showRefresh: ComputedRef<boolean>

  /**
   * @desc 是否显示列设置
   */
  showColumnSetting: ComputedRef<boolean>

  /**
   * @desc 是否显示高级筛选
   */
  showFilter: ComputedRef<boolean>

  /**
   * @desc 是否显示导出
   */
  showExport: ComputedRef<boolean>

  /**
   * @desc 是否显示全屏
   */
  showFullscreen: ComputedRef<boolean>

  /**
   * @desc 列设置项
   */
  columnItems: ComputedRef<TablePlusColumnSettingItem[]>

  /**
   * @desc 初始默认列设置项（用于列设置重置）
   */
  defaultColumnItems: ComputedRef<TablePlusColumnSettingItem[]>

  /**
   * @desc 导出用的列信息
   */
  columnMetas: ComputedRef<TablePlusColumnMeta[]>

  /**
   * @desc 可参与高级筛选的字段元信息
   */
  filterFields: ComputedRef<TablePlusFilterFieldMeta[]>

  /**
   * @desc 已应用的高级筛选条件列表
   */
  filterConditions: ComputedRef<TablePlusFilterCondition[]>

  /**
   * @desc 多条件组合逻辑
   */
  filterLogic: ComputedRef<TablePlusFilterLogic>

  /**
   * @desc 当前生效的筛选条件数量
   */
  activeFilterCount: ComputedRef<number>

  /**
   * @desc 钉选到表格顶部的快捷筛选条件
   */
  pinnedFilterConditions: ComputedRef<TablePlusFilterCondition[]>

  /**
   * @desc 表格尺寸
   */
  size: Ref<TablePlusSize>

  /**
   * @desc 是否斑马纹
   */
  striped: Ref<boolean>

  /**
   * @desc 是否显示序号列
   */
  indexCol: Ref<boolean>

  /**
   * @desc 是否显示选择列
   */
  selectionCol: Ref<boolean>

  /**
   * @desc 是否开启分页
   */
  showPagination: Ref<boolean>

  /**
   * @desc 分页位置
   */
  paginationPlacement: Ref<TablePlusPaginationPlacement>

  /**
   * @desc 实际渲染的表格列
   */
  columns: ComputedRef<TableColumnsType>

  /**
   * @desc 表格数据
   */
  dataSource: ComputedRef<TablePlusRecord[]>

  /**
   * @desc 行唯一键
   */
  rowKey: ComputedRef<TableProps['rowKey']>

  /**
   * @desc 行选择配置
   */
  rowSelection: ComputedRef<TableProps['rowSelection']>

  /**
   * @desc 分页配置
   */
  pagination: ComputedRef<TableProps['pagination']>

  /**
   * @desc 是否显示边框
   */
  bordered: ComputedRef<boolean>

  /**
   * @desc 滚动配置
   */
  scroll: ComputedRef<TableProps['scroll']>

  /**
   * @desc 斑马纹行类名
   */
  getRowClassName: (record: TablePlusRecord, index: number) => string

  /**
   * @desc 批量应用列显隐与排序
   */
  applyColumnSettings: (items: TablePlusColumnSettingItem[]) => void

  /**
   * @desc 应用列预设
   */
  applyColumnPreset: (keys: string[]) => void

  /**
   * @desc 应用高级筛选条件
   */
  applyFilters: (
    conditions: TablePlusFilterCondition[],
    logic: TablePlusFilterLogic
  ) => void

  /**
   * @desc 清空高级筛选条件
   */
  resetFilters: () => void

  /**
   * @desc 更新某条已钉选条件的值并实时生效
   */
  updatePinnedFilterValue: (
    id: string,
    value: TablePlusFilterCondition['value']
  ) => void

  /**
   * @desc 取消钉选指定条件
   */
  unpinFilterCondition: (id: string) => void

  /**
   * @desc 触发刷新
   */
  refresh: () => void
}

const tableContextKey: InjectionKey<TablePlusContext> = Symbol('TableContext')

export function provideContext(context: TablePlusContext) {
  provide(tableContextKey, context)
}

export function useContext() {
  const context = inject(tableContextKey)
  if (!context) {
    throw new Error('useContext() 必须在 TablePlus 内使用')
  }
  return context
}
