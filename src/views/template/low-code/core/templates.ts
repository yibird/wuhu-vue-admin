import type { AiPageKind, LowCodeAiPlan } from './ai'

/**
 * Marsview 场景页面模板定义（可一键套用至当前画布，支持完整撤销）
 */
export interface PageSceneTemplate {
  id: string
  name: string
  category: '业务管理' | '数据看板' | '流程详情' | '综合工作台'
  icon: string
  accent: string
  description: string
  tags: string[]
  build: () => LowCodeAiPlan
}

function makePlan(
  id: string,
  kind: AiPageKind,
  partial: Pick<
    LowCodeAiPlan,
    'title' | 'summary' | 'components' | 'variables' | 'dataSources' | 'queries'
  >
): LowCodeAiPlan {
  return {
    id,
    engine: 'local',
    kind,
    prompt: partial.title,
    fields: [],
    highlights: [],
    warnings: [],
    ...partial,
  }
}

export const PAGE_SCENE_TEMPLATES: PageSceneTemplate[] = [
  {
    id: 'mars-crud',
    name: '标准 CRUD 管理页',
    category: '业务管理',
    icon: 'i-lucide:table-properties',
    accent: '#1677ff',
    description:
      '包含查询表单、增强表格（行编辑/删除事件流）与弹窗录入表单，开箱即用。',
    tags: ['SearchForm', 'Table', 'Modal', '事件流'],
    build: () =>
      makePlan('tpl-mars-crud', 'table', {
        title: '标准 CRUD 管理页',
        summary: '内置查询筛选、数据表格、行操作事件流及弹窗表单联动',
        variables: [
          {
            id: 'var-crud-filter',
            name: 'searchKeyword',
            type: 'string',
            scope: 'page',
            initial: { type: 'value', value: '' },
            description: '当前筛选关键词',
          },
          {
            id: 'var-crud-editing',
            name: 'editingRecord',
            type: 'json',
            scope: 'page',
            initial: { type: 'value', value: {} },
            description: '弹窗当前编辑行数据',
          },
        ],
        components: [
          {
            id: 'tpl-crud-root',
            type: 'Flex',
            name: 'CRUD 页面容器',
            style: {
              layout: 'flex',
              direction: 'column',
              gap: 14,
              padding: '16px',
              background: '#f8fafc',
            },
            children: [
              {
                id: 'tpl-crud-search',
                type: 'SearchForm',
                name: '订单筛选区',
                props: {
                  searchText: '查询',
                  resetText: '重置',
                  showReset: true,
                  bordered: true,
                },
                events: [
                  {
                    name: 'search',
                    actions: [],
                    flow: [
                      {
                        id: 'flow-crud-search-1',
                        type: 'setVariable',
                        title: '写入筛选条件',
                        enabled: true,
                        config: {
                          name: 'searchKeyword',
                          value: '$event.keyword || ""',
                          isExpression: true,
                        },
                      },
                      {
                        id: 'flow-crud-search-2',
                        type: 'showMessage',
                        title: '反馈查询状态',
                        enabled: true,
                        config: {
                          type: 'success',
                          content: '已按筛选条件刷新列表',
                          duration: 2,
                        },
                      },
                    ],
                  },
                ],
                children: [
                  {
                    id: 'tpl-crud-search-kw',
                    type: 'FormItem',
                    name: '关键词项',
                    props: { label: '项目名称', name: 'keyword' },
                    style: { width: '240px' },
                    children: [
                      {
                        id: 'tpl-crud-search-input',
                        type: 'Input',
                        name: '关键词输入',
                        props: {
                          name: 'keyword',
                          placeholder: '输入名称搜索',
                          allowClear: true,
                        },
                      },
                    ],
                  },
                  {
                    id: 'tpl-crud-search-status',
                    type: 'FormItem',
                    name: '状态项',
                    props: { label: '状态', name: 'status' },
                    style: { width: '200px' },
                    children: [
                      {
                        id: 'tpl-crud-search-select',
                        type: 'Select',
                        name: '状态选择',
                        props: {
                          name: 'status',
                          placeholder: '全部状态',
                          allowClear: true,
                          options: [
                            { label: '进行中', value: '进行中' },
                            { label: '已完成', value: '已完成' },
                            { label: '待处理', value: '待处理' },
                          ],
                        },
                      },
                    ],
                  },
                ],
              },
              {
                id: 'tpl-crud-card',
                type: 'Card',
                name: '列表卡片',
                props: { title: '', bordered: true },
                children: [
                  {
                    id: 'tpl-crud-table',
                    type: 'Table',
                    name: '业务数据表',
                    props: {
                      title: '项目管理列表',
                      showToolbar: true,
                      showCreate: true,
                      createText: '新建项目',
                      showRefresh: true,
                      selectable: true,
                      pagination: true,
                      pageSize: 10,
                      rowActions: [
                        { key: 'edit', label: '编辑' },
                        { key: 'delete', label: '删除', danger: true },
                      ],
                    },
                    events: [
                      {
                        name: 'create',
                        actions: [],
                        flow: [
                          {
                            id: 'flow-crud-open-create',
                            type: 'componentMethod',
                            title: '打开新建弹窗',
                            enabled: true,
                            config: {
                              targetNodeId: 'tpl-crud-modal',
                              method: 'open',
                            },
                          },
                          {
                            id: 'flow-crud-reset-form',
                            type: 'componentMethod',
                            title: '重置弹窗表单',
                            enabled: true,
                            config: {
                              targetNodeId: 'tpl-crud-form',
                              method: 'resetFields',
                            },
                          },
                        ],
                      },
                      {
                        name: 'rowAction',
                        actions: [],
                        flow: [
                          {
                            id: 'flow-crud-branch',
                            type: 'condition',
                            title: '判断操作类型',
                            enabled: true,
                            config: {
                              mode: 'expression',
                              expression: "$event.action === 'delete'",
                            },
                            trueBranch: [
                              {
                                id: 'flow-crud-del-confirm',
                                type: 'confirm',
                                title: '删除二次确认',
                                enabled: true,
                                config: {
                                  title: '确认删除「{{$event.record.name}}」？',
                                  content:
                                    '删除后该记录将无法恢复，请谨慎操作。',
                                  okText: '确认删除',
                                  cancelText: '取消',
                                  okType: 'danger',
                                },
                                okBranch: [
                                  {
                                    id: 'flow-crud-del-msg',
                                    type: 'showMessage',
                                    title: '删除成功提示',
                                    enabled: true,
                                    config: {
                                      type: 'success',
                                      content:
                                        '已删除记录：{{$event.record.name}}',
                                    },
                                  },
                                ],
                                cancelBranch: [],
                              },
                            ],
                            falseBranch: [
                              {
                                id: 'flow-crud-set-rec',
                                type: 'setVariable',
                                title: '缓存当前行',
                                enabled: true,
                                config: {
                                  name: 'editingRecord',
                                  value: '$event.record',
                                  isExpression: true,
                                },
                              },
                              {
                                id: 'flow-crud-open-edit',
                                type: 'componentMethod',
                                title: '打开编辑弹窗',
                                enabled: true,
                                config: {
                                  targetNodeId: 'tpl-crud-modal',
                                  method: 'open',
                                },
                              },
                              {
                                id: 'flow-crud-fill-form',
                                type: 'componentMethod',
                                title: '回填弹窗表单',
                                enabled: true,
                                config: {
                                  targetNodeId: 'tpl-crud-form',
                                  method: 'setFieldsValue',
                                  arg: '$event.record',
                                  isExpression: true,
                                },
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
              {
                id: 'tpl-crud-modal',
                type: 'Modal',
                name: '项目编辑弹窗',
                props: {
                  title: '新建 / 编辑项目',
                  width: 560,
                  open: false,
                  showFooter: true,
                  okText: '保存提交',
                  cancelText: '取消',
                },
                events: [
                  {
                    name: 'ok',
                    actions: [],
                    flow: [
                      {
                        id: 'flow-crud-save-msg',
                        type: 'showMessage',
                        title: '保存提示',
                        enabled: true,
                        config: { type: 'success', content: '项目数据已保存' },
                      },
                      {
                        id: 'flow-crud-close-modal',
                        type: 'componentMethod',
                        title: '关闭弹窗',
                        enabled: true,
                        config: {
                          targetNodeId: 'tpl-crud-modal',
                          method: 'close',
                        },
                      },
                    ],
                  },
                ],
                children: [
                  {
                    id: 'tpl-crud-form',
                    type: 'Form',
                    name: '弹窗表单',
                    props: { layout: 'vertical' },
                    children: [
                      {
                        id: 'tpl-crud-f-name',
                        type: 'FormItem',
                        name: '项目名称',
                        props: {
                          label: '项目名称',
                          name: 'name',
                          required: true,
                        },
                        children: [
                          {
                            id: 'tpl-crud-i-name',
                            type: 'Input',
                            name: '名称输入',
                            props: {
                              name: 'name',
                              placeholder: '请输入项目名称',
                            },
                          },
                        ],
                      },
                      {
                        id: 'tpl-crud-f-owner',
                        type: 'FormItem',
                        name: '负责人',
                        props: {
                          label: '负责人',
                          name: 'owner',
                          required: true,
                        },
                        children: [
                          {
                            id: 'tpl-crud-i-owner',
                            type: 'Input',
                            name: '负责人输入',
                            props: {
                              name: 'owner',
                              placeholder: '请输入负责人',
                            },
                          },
                        ],
                      },
                      {
                        id: 'tpl-crud-f-amount',
                        type: 'FormItem',
                        name: '预算金额',
                        props: { label: '预算金额', name: 'amount' },
                        children: [
                          {
                            id: 'tpl-crud-i-amount',
                            type: 'InputNumber',
                            name: '金额输入',
                            props: { name: 'amount', min: 0, step: 1000 },
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
  },
  {
    id: 'mars-dashboard',
    name: '经营数据统计看板',
    category: '数据看板',
    icon: 'i-lucide:bar-chart-3',
    accent: '#13c2c2',
    description:
      '4 宫格 KPI 趋势卡 + 折线/柱状/环形图表联动分析 + 实时明细表格。',
    tags: ['StatisticCard', 'LineChart', 'BarChart', 'PieChart'],
    build: () =>
      makePlan('tpl-mars-dashboard', 'dashboard', {
        title: '经营数据统计看板',
        summary: '多图表可视化 BI 看板，适配 PC 与平板响应式布局',
        components: [
          {
            id: 'tpl-bi-root',
            type: 'Flex',
            name: '数据看板容器',
            style: {
              layout: 'flex',
              direction: 'column',
              gap: 14,
              padding: '16px',
              background: '#f8fafc',
            },
            children: [
              {
                id: 'tpl-bi-kpis',
                type: 'Grid',
                name: '核心指标行',
                style: { layout: 'grid', columns: 4, gap: 12, padding: '0px' },
                children: [
                  {
                    id: 'tpl-bi-kpi-1',
                    type: 'StatisticCard',
                    name: '营收指标',
                    props: {
                      title: '本月累计营收',
                      value: '¥ 1,284,600',
                      trend: '+18.2%',
                      trendType: 'up',
                      subtitle: '较上月同期',
                      icon: 'i-lucide:wallet',
                      accentColor: '#1677ff',
                    },
                  },
                  {
                    id: 'tpl-bi-kpi-2',
                    type: 'StatisticCard',
                    name: '活跃用户',
                    props: {
                      title: '月活跃用户 (MAU)',
                      value: '46,820',
                      trend: '+12.4%',
                      trendType: 'up',
                      subtitle: '较上月同期',
                      icon: 'i-lucide:users',
                      accentColor: '#13c2c2',
                    },
                  },
                  {
                    id: 'tpl-bi-kpi-3',
                    type: 'StatisticCard',
                    name: '转化率',
                    props: {
                      title: '付费转化率',
                      value: '6.84%',
                      trend: '+0.9%',
                      trendType: 'up',
                      subtitle: '近 30 天均值',
                      icon: 'i-lucide:target',
                      accentColor: '#52c41a',
                    },
                  },
                  {
                    id: 'tpl-bi-kpi-4',
                    type: 'StatisticCard',
                    name: '工单响应',
                    props: {
                      title: '平均响应时长',
                      value: '14.2 min',
                      trend: '-8.5%',
                      trendType: 'down',
                      subtitle: '耗时下降更优',
                      icon: 'i-lucide:clock',
                      accentColor: '#722ed1',
                    },
                  },
                ],
              },
              {
                id: 'tpl-bi-charts-top',
                type: 'Grid',
                name: '趋势与分布',
                style: { layout: 'grid', columns: 3, gap: 12, padding: '0px' },
                children: [
                  {
                    id: 'tpl-bi-line-card',
                    type: 'Card',
                    name: '趋势卡片',
                    props: { title: '近半年营收增长趋势', bordered: true },
                    style: { span: 2 },
                    children: [
                      {
                        id: 'tpl-bi-area',
                        type: 'AreaChart',
                        name: '营收面积图',
                        props: {
                          title: '',
                          height: 290,
                          smooth: true,
                          color: '#1677ff',
                        },
                      },
                    ],
                  },
                  {
                    id: 'tpl-bi-pie-card',
                    type: 'Card',
                    name: '渠道占比卡片',
                    props: { title: '渠道流量占比', bordered: true },
                    children: [
                      {
                        id: 'tpl-bi-pie',
                        type: 'PieChart',
                        name: '渠道环图',
                        props: { title: '', height: 290, donut: true },
                      },
                    ],
                  },
                ],
              },
              {
                id: 'tpl-bi-charts-bottom',
                type: 'Grid',
                name: '对比与健康度',
                style: { layout: 'grid', columns: 2, gap: 12, padding: '0px' },
                children: [
                  {
                    id: 'tpl-bi-bar-card',
                    type: 'Card',
                    name: '区域业绩卡片',
                    props: { title: '各大区季度业绩对比', bordered: true },
                    children: [
                      {
                        id: 'tpl-bi-bar',
                        type: 'BarChart',
                        name: '区域柱状图',
                        props: { title: '', height: 260, color: '#13c2c2' },
                      },
                    ],
                  },
                  {
                    id: 'tpl-bi-gauge-card',
                    type: 'Card',
                    name: 'SLA 达成卡片',
                    props: { title: '核心服务 SLA 指标', bordered: true },
                    children: [
                      {
                        id: 'tpl-bi-gauge',
                        type: 'GaugeChart',
                        name: 'SLA 仪表盘',
                        props: {
                          title: 'SLA 达成率',
                          value: 96.4,
                          max: 100,
                          unit: '%',
                          height: 260,
                          color: '#52c41a',
                        },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
  },
  {
    id: 'mars-detail',
    name: '工单 / 审批详情页',
    category: '流程详情',
    icon: 'i-lucide:file-check-2',
    accent: '#722ed1',
    description:
      '面包屑 + 流程步骤条 + 结构化详情描述 + 审批操作反馈 + 处理时间轴。',
    tags: ['Breadcrumb', 'Steps', 'Descriptions', 'Timeline'],
    build: () =>
      makePlan('tpl-mars-detail', 'detail', {
        title: '工单审批详情页',
        summary: '企业级单据详情与审批追踪标准布局',
        components: [
          {
            id: 'tpl-dt-root',
            type: 'Flex',
            name: '详情页容器',
            style: {
              layout: 'flex',
              direction: 'column',
              gap: 14,
              padding: '16px',
              background: '#f8fafc',
            },
            children: [
              {
                id: 'tpl-dt-crumb',
                type: 'Breadcrumb',
                name: '顶部导航',
                props: {
                  items: [
                    { title: '审批中心' },
                    { title: '发布变更单' },
                    { title: 'WO-20261209-001' },
                  ],
                },
              },
              {
                id: 'tpl-dt-steps-card',
                type: 'Card',
                name: '流程进度卡',
                props: { title: '审批流转进度', bordered: true },
                children: [
                  {
                    id: 'tpl-dt-steps',
                    type: 'Steps',
                    name: '审批步骤',
                    props: { current: 1, size: 'small' },
                  },
                ],
              },
              {
                id: 'tpl-dt-main',
                type: 'Grid',
                name: '主体双列',
                style: { layout: 'grid', columns: 3, gap: 12, padding: '0px' },
                children: [
                  {
                    id: 'tpl-dt-info-card',
                    type: 'Card',
                    name: '基础信息卡',
                    props: { title: '变更单详情', bordered: true },
                    style: { span: 2 },
                    children: [
                      {
                        id: 'tpl-dt-desc',
                        type: 'Descriptions',
                        name: '单据详情',
                        props: { title: '', column: 2, bordered: true },
                      },
                    ],
                  },
                  {
                    id: 'tpl-dt-log-card',
                    type: 'Card',
                    name: '日志时间轴卡',
                    props: { title: '审批处理记录', bordered: true },
                    children: [
                      {
                        id: 'tpl-dt-timeline',
                        type: 'Timeline',
                        name: '处理记录',
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
  },
  {
    id: 'mars-workspace',
    name: '多标签综合工作台',
    category: '综合工作台',
    icon: 'i-lucide:layout-dashboard',
    accent: '#fa8c16',
    description:
      '系统横幅 + 标签页视图 + 雷达图与动态列表组合的敏捷研发工作台。',
    tags: ['Alert', 'Tabs', 'RadarChart', 'List'],
    build: () =>
      makePlan('tpl-mars-workspace', 'dashboard', {
        title: '多标签综合工作台',
        summary: '集成横幅公告、页签分组、能力雷达图与动态流',
        components: [
          {
            id: 'tpl-ws-root',
            type: 'Flex',
            name: '工作台容器',
            style: {
              layout: 'flex',
              direction: 'column',
              gap: 14,
              padding: '16px',
              background: '#f8fafc',
            },
            children: [
              {
                id: 'tpl-ws-alert',
                type: 'Alert',
                name: '运行公告',
                props: {
                  type: 'info',
                  showIcon: true,
                  message: '当前工作区已启用 STG / PRE / PRD 三环境发布通道',
                  description:
                    '任何页面编排修改可先发布至 STG 验证后再一键晋级生产。',
                },
              },
              {
                id: 'tpl-ws-card',
                type: 'Card',
                name: '主工作区',
                props: { title: '平台运行工作台', bordered: true },
                children: [
                  {
                    id: 'tpl-ws-tabs',
                    type: 'Tabs',
                    name: '视图切换',
                    props: {
                      type: 'line',
                      items: [
                        { label: '综合概览', value: 'overview' },
                        { label: '发布记录', value: 'releases' },
                        { label: '质量评估', value: 'quality' },
                      ],
                    },
                    children: [
                      {
                        id: 'tpl-ws-grid',
                        type: 'Grid',
                        name: '概览双栏',
                        style: {
                          layout: 'grid',
                          columns: 2,
                          gap: 12,
                          padding: '8px 0',
                        },
                        children: [
                          {
                            id: 'tpl-ws-radar',
                            type: 'RadarChart',
                            name: '健康度雷达',
                            props: { title: '应用质量雷达评估', height: 280 },
                          },
                          {
                            id: 'tpl-ws-list',
                            type: 'List',
                            name: '发布动态列表',
                            props: {
                              header: '最近环境变更动态',
                              bordered: true,
                            },
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
  },
]
