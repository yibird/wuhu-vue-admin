/**
 * Widget 组件统一出口
 *
 * 组件目录名与组件名并非严格一一对应(form / form-item / area-chart),
 * 集中导出后调用方无需关心目录结构。
 *
 * 日期类组件仅在画布真正渲染该节点时才需要,保持 defineAsyncComponent,
 * 若改成静态 re-export 会把它们并入主 chunk。
 */
export { default as AreaChart } from './area-chart/index.vue'
export { default as Avatar } from './avatar/index.vue'
export { default as BarChart } from './bar-chart/index.vue'
export { default as Breadcrumb } from './breadcrumb/index.vue'
export { default as Button } from './button/index.vue'
export { default as Card } from './card/index.vue'
export { default as Checkbox } from './checkbox/index.vue'
export { default as Collapse } from './collapse/index.vue'
export { default as Descriptions } from './descriptions/index.vue'
export { default as Divider } from './divider/index.vue'
export { default as Drawer } from './drawer/index.vue'
export { default as Form } from './form/index.vue'
export { default as FormItem } from './form-item/index.vue'
export { default as GaugeChart } from './gauge-chart/index.vue'
export { default as Icon } from './icon/index.vue'
export { default as Iframe } from './iframe/index.vue'
export { default as LineChart } from './line-chart/index.vue'
export { default as Link } from './link/index.vue'
export { default as List } from './list/index.vue'
export { default as Modal } from './modal/index.vue'
export { default as Paragraph } from './paragraph/index.vue'
export { default as PieChart } from './pie-chart/index.vue'
export { default as RadarChart } from './radar-chart/index.vue'
export { default as RichText } from './rich-text/index.vue'
export { default as SearchForm } from './search-form/index.vue'
export { default as SlotOutlet } from './slot-outlet/index.vue'
export { default as StatisticCard } from './statistic-card/index.vue'
export { default as Steps } from './steps/index.vue'
export { default as Table } from './table/index.vue'
export { default as Tabs } from './tabs/index.vue'
export { default as Tag } from './tag/index.vue'
export { default as Text } from './text/index.vue'
export { default as Timeline } from './timeline/index.vue'
export { default as Title } from './title/index.vue'
export { default as Upload } from './upload/index.vue'
export { default as WidgetCatalog } from './widget-catalog/index.vue'

/**
 * 日期类组件按需加载,避免 antdv 的 Picker 系列进入主 chunk
 */
export const DatePicker = defineAsyncComponent(
  () => import('./date-picker/index.vue')
)
export const DateRangePicker = defineAsyncComponent(
  () => import('./date-range-picker/index.vue')
)
export const TimePicker = defineAsyncComponent(
  () => import('./time-picker/index.vue')
)
