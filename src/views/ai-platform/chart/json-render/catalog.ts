import { type } from 'arktype'

import type { ChartType } from '@/views/template/chart-designer/types'

/**
 * 与 chart-designer 引擎支持的类型保持一致,新增图表类型时两处需同步。
 */
export const CHART_TYPES = [
  'area',
  'line',
  'bar',
  'pie',
  'funnel',
  'scatter',
  'radar',
  'gauge',
  'heatmap',
  'treemap',
  'sunburst',
  'boxplot',
  'candlestick',
  'graph',
  'pictorialBar',
  'sankey',
] as const satisfies readonly ChartType[]

export type AiChartType = (typeof CHART_TYPES)[number]

/**
 * 图表数据行,label 为类目、value 为数值。
 */
const chartRowsSchema = type({
  label: 'string',
  value: 'number',
}).array()

const tabOptionSchema = type({
  label: 'string',
  value: 'string',
}).array()

const checklistItemSchema = type({
  'id?': 'string',
  title: 'string',
  'meta?': 'string',
  'checked?': 'boolean',
  'priority?': type.enumerated('high', 'medium', 'low'),
}).array()

/**
 * 生成式 UI 的组件与动作清单。
 * 该 catalog 同时用于渲染注册表、spec 校验与 system prompt 生成,保证模型可用的组件与前端渲染能力一致。
 */
export const catalog = {
  components: {
    Card: {
      props: type({
        'title?': 'string',
        'subtitle?': 'string',
        'badge?': 'string',
      }),
      slots: ['default'] as const,
      description: '卡片容器,可带标题与角标,用于分组承载子组件',
    },
    Grid: {
      props: type({
        columns: '1 <= number.integer <= 4 = 2',
        gap: 'number = 12',
      }),
      slots: ['default'] as const,
      description: '多列网格布局,列数 1-4',
    },
    Stack: {
      props: type({
        direction: type.enumerated('row', 'column').default('column'),
        gap: 'number = 10',
        'wrap?': 'boolean',
        'align?': type.enumerated('start', 'center', 'end', 'stretch'),
      }),
      slots: ['default'] as const,
      description: '弹性排列容器,支持横向或纵向编排按钮、标签与子模块',
    },
    Heading: {
      props: type({
        text: 'string',
        level: '1 <= number.integer <= 4 = 2',
      }),
      description: '标题文本,level 1-4 对应不同字号',
    },
    Text: {
      props: type({
        content: 'string',
        'tone?': type.enumerated('default', 'muted', 'accent'),
      }),
      description: '正文段落,可选 tone 语义色',
    },
    Stat: {
      props: type({
        label: 'string',
        value: 'string | number',
        'trend?': 'string',
        'formatter?': type.enumerated('number', 'currency', 'percent'),
      }),
      description: '单一指标卡,formatter 控制数值格式化方式',
    },
    Table: {
      props: type({
        columns: 'string[]',
        rows: '(string | number)[][]',
      }),
      description: '结构化数据表格,rows 每行长度需与 columns 一致',
    },
    Chart: {
      props: type({
        type: type.enumerated(...CHART_TYPES),
        'title?': 'string',
        height: 'number = 260',
        rows: chartRowsSchema,
        'switchable?': 'boolean',
      }),
      description:
        '交互式图表,rows 为 类目-数值 数组,switchable 允许切换图表形态',
    },
    Button: {
      props: type({
        label: 'string',
        'variant?': type.enumerated('default', 'primary', 'ghost'),
      }),
      description: '按钮,press 事件可绑定 ask 或 setState 动作',
    },
    Badge: {
      props: type({
        label: 'string',
        'tone?': type.enumerated(
          'default',
          'primary',
          'success',
          'warning',
          'danger'
        ),
      }),
      description: '语义徽标,用于标注优先级、状态或分类',
    },
    Alert: {
      props: type({
        title: 'string',
        'description?': 'string',
        'tone?': type.enumerated('info', 'success', 'warning', 'danger'),
      }),
      description: '语义洞察/风险提示条',
    },
    Progress: {
      props: type({
        label: 'string',
        value: '0 <= number <= 100',
        'hint?': 'string',
        'tone?': type.enumerated('primary', 'success', 'warning', 'danger'),
      }),
      description: '进度条指标,value 为 0-100 的百分比',
    },
    Tabs: {
      props: type({
        options: tabOptionSchema,
        'value?': 'string',
      }),
      description: '分段切换器,可配合 $bindState 绑定状态路径动态切换视图内容',
    },
    Checklist: {
      props: type({
        'title?': 'string',
        items: checklistItemSchema,
      }),
      description: '可交互待办执行清单,支持实时勾选完成进度',
    },
  },
  actions: {
    ask: {
      params: type({ prompt: 'string' }),
      description: '向 Agent 发送一条追问',
    },
  },
} as const

export type CatalogComponents = typeof catalog.components
export type CatalogComponentName = keyof CatalogComponents
export type CatalogComponentProps<K extends CatalogComponentName> =
  CatalogComponents[K]['props']['infer']
export type CatalogActionName = keyof typeof catalog.actions
