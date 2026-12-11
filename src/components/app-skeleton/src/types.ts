/**
 * AppSkeleton 配置
 */
export interface AppSkeletonProps {
  /**
   * @desc 是否显示骨架
   * @default false
   */
  loading?: boolean
  /**
   * @desc 骨架形态
   * - block:标题 + 段落,用于详情、面板等区块
   * - card:带头像的卡片,配合 count / columns 铺成网格
   * - line:单行,用于表格与列表
   * @default 'block'
   */
  variant?: 'block' | 'card' | 'line'
  /**
   * @desc 骨架数量
   * @default 1
   */
  count?: number
  /**
   * @desc card 形态的网格列数
   * @default 4
   */
  columns?: number
}
