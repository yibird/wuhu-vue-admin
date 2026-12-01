import type { ComposeOption, EChartsType, SetOptionOpts } from 'echarts/core'
import type {
  BarSeriesOption,
  BoxplotSeriesOption,
  CandlestickSeriesOption,
  FunnelSeriesOption,
  GaugeSeriesOption,
  GraphSeriesOption,
  HeatmapSeriesOption,
  LineSeriesOption,
  PictorialBarSeriesOption,
  PieSeriesOption,
  RadarSeriesOption,
  SankeySeriesOption,
  ScatterSeriesOption,
  SunburstSeriesOption,
  TreemapSeriesOption,
} from 'echarts/charts'
import type {
  DatasetComponentOption,
  GraphicComponentOption,
  GridComponentOption,
  LegendComponentOption,
  RadarComponentOption,
  TooltipComponentOption,
  VisualMapComponentOption,
} from 'echarts/components'
import type { LoadingOptions } from 'vue-echarts'

/**
 * 图表系列
 */
export type ChartSeriesOption =
  | BarSeriesOption
  | BoxplotSeriesOption
  | CandlestickSeriesOption
  | FunnelSeriesOption
  | GaugeSeriesOption
  | GraphSeriesOption
  | HeatmapSeriesOption
  | LineSeriesOption
  | PictorialBarSeriesOption
  | PieSeriesOption
  | RadarSeriesOption
  | SankeySeriesOption
  | ScatterSeriesOption
  | SunburstSeriesOption
  | TreemapSeriesOption

/**
 * 图表组件
 */
export type ChartComponentOption =
  | DatasetComponentOption
  | GraphicComponentOption
  | GridComponentOption
  | LegendComponentOption
  | RadarComponentOption
  | TooltipComponentOption
  | VisualMapComponentOption

/**
 * 项目注册的完整图表配置
 */
export type ChartOption = ComposeOption<
  ChartSeriesOption | ChartComponentOption
>

/**
 * 基础图表配置
 *
 * 对应 BasicChart 注册的折线/柱状/饼图模块。
 */
export type BasicChartOption = ComposeOption<
  | BarSeriesOption
  | DatasetComponentOption
  | GridComponentOption
  | LegendComponentOption
  | LineSeriesOption
  | PieSeriesOption
  | TooltipComponentOption
>

/**
 * 图表主题
 */
export interface ChartTheme {
  /**
   * @desc 当前主题模式
   */
  mode: 'light' | 'dark'

  /**
   * @desc 是否为暗色主题
   */
  isDark: boolean

  /**
   * @desc 图表调色板,首项恒为项目主题色
   */
  palette: string[]

  /**
   * @desc 画布/容器背景色,用于处理图形描边等场景
   */
  surface: string

  /**
   * @desc 文字颜色
   */
  text: {
    main: string
    secondary: string
    muted: string
  }

  /**
   * @desc 坐标轴线颜色
   */
  axisLine: string

  /**
   * @desc 网格分割线颜色
   */
  splitLine: string

  /**
   * @desc Tooltip 默认样式
   */
  tooltip: {
    backgroundColor: string
    borderColor: string
    borderWidth: number
    extraCssText: string
    textStyle: {
      color: string
    }
  }

  /**
   * @desc 字体配置
   */
  font: {
    family: string
    weight: number
  }

  /**
   * @desc Loading 默认样式
   */
  loading: LoadingOptions
}

/**
 * Chart 组件属性
 */
export interface ChartProps {
  /**
   * @desc 图表配置
   */
  option: ChartOption

  /**
   * @desc 是否显示加载态
   * @default false
   */
  loading?: boolean

  /**
   * @desc 加载态样式
   */
  loadingOptions?: LoadingOptions

  /**
   * @desc 是否跟随容器尺寸变化自动重绘
   * @default true
   */
  autoresize?: boolean

  /**
   * @desc 是否由调用方手动调用 setOption 更新图表
   * @default false
   */
  manualUpdate?: boolean

  /**
   * @desc 图表高度,数字按像素处理
   * @default '100%'
   */
  height?: number | string
}

/**
 * Chart 组件暴露的方法
 */
export interface ChartExpose {
  /**
   * @desc ECharts 实例
   */
  readonly chart: EChartsType | undefined

  /**
   * @desc 手动更新图表配置
   */
  setOption: (option: ChartOption, opts?: SetOptionOpts) => void

  /**
   * @desc 重绘图表
   */
  resize: () => void
}
