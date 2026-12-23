import { clonePlain, createNodeId } from '../schema'
import { parsePromptIntent } from './parser'
import type { ParsedPromptIntent } from './parser'
import type {
  AiPageKind,
  AiParsedField,
  LowCodeAiPlan,
  LowCodeAiSuggestion,
  NodeFactory,
} from './types'
import type {
  ActionSchema,
  ComponentSchema,
  DataSourceSchema,
  QuerySchema,
  StyleSchema,
  VariableSchema,
} from '../schema/types'

const PAGE_CONTAINER_STYLE: StyleSchema = {
  layout: 'flex',
  direction: 'column',
  gap: 16,
  padding: '24px',
  minHeight: 840,
}

const KIND_LABELS: Record<AiPageKind, string> = {
  dashboard: '数据看板',
  table: '管理列表',
  form: '表单页',
  detail: '详情页',
  landing: '展示页',
  section: '增量区块',
}

export const LOW_CODE_AI_SUGGESTIONS: LowCodeAiSuggestion[] = [
  {
    id: 'contract-table',
    title: '合同管理列表页',
    tag: '列表 + 数据源',
    icon: 'i-lucide:table',
    prompt:
      '生成一个合同管理列表页，包含合同编号、甲方客户、合同金额、签署日期、审批状态和备注，顶部带搜索筛选和统计指标',
  },
  {
    id: 'employee-form',
    title: '两列员工入职表单',
    tag: '表单 + 动作',
    icon: 'i-lucide:clipboard-list',
    prompt:
      '生成一个两列布局的员工入职录入表单，包含姓名、手机号、邮箱、部门、角色、入职日期、附件和备注',
  },
  {
    id: 'sales-dashboard',
    title: '销售经营数据看板',
    tag: '看板 + KPI',
    icon: 'i-lucide:layout-dashboard',
    prompt:
      '生成销售经营数据看板，包含销售额、订单量、活跃用户、转化率四列指标卡，以及季度目标进度和明细表',
  },
  {
    id: 'login-form',
    title: '登录认证页',
    tag: '登录表单',
    icon: 'i-lucide:log-in',
    prompt: '生成一个账号登录页面，包含用户名、密码、记住我，底部提交按钮',
  },
  {
    id: 'project-detail',
    title: '项目审批详情页',
    tag: '详情页',
    icon: 'i-lucide:file-text',
    prompt:
      '生成项目审批详情页，展示项目名称、负责人、预算金额、优先级、截止日期和备注说明',
  },
  {
    id: 'product-landing',
    title: '产品特性展示页',
    tag: '展示页',
    icon: 'i-lucide:sparkles',
    prompt: '生成一个低代码平台产品特性介绍展示页，三列特性卡片和行动按钮',
  },
]

function makeNode(
  create: NodeFactory,
  type: string,
  overrides: {
    name?: string
    props?: Record<string, unknown>
    style?: StyleSchema
    bindings?: Record<string, string>
    events?: ComponentSchema['events']
    children?: ComponentSchema[]
  } = {}
): ComponentSchema | undefined {
  const base = create(type)
  if (!base) return undefined
  if (overrides.name) base.name = overrides.name
  if (overrides.props) {
    base.props = { ...base.props, ...clonePlain(overrides.props) }
  }
  if (overrides.style) {
    base.style = { ...base.style, ...clonePlain(overrides.style) }
  }
  if (overrides.bindings) {
    base.bindings = { ...base.bindings, ...overrides.bindings }
  }
  if (overrides.events) {
    base.events = clonePlain(overrides.events)
  }
  if (overrides.children) {
    base.children = overrides.children
  }
  return base
}

function compact(list: Array<ComponentSchema | undefined>): ComponentSchema[] {
  return list.filter((item): item is ComponentSchema => Boolean(item))
}

function createHeader(
  create: NodeFactory,
  title: string,
  subtitle: string,
  actions: Array<ComponentSchema | undefined> = []
) {
  return makeNode(create, 'Flex', {
    name: '页面标题栏',
    style: {
      layout: 'flex',
      direction: 'row',
      justify: 'between',
      align: 'center',
      gap: 12,
      padding: '0px',
    },
    children: compact([
      makeNode(create, 'Flex', {
        name: '标题文案',
        style: { layout: 'flex', direction: 'column', gap: 4, padding: '0px' },
        children: compact([
          makeNode(create, 'Title', { props: { text: title, level: 3 } }),
          makeNode(create, 'Text', {
            props: { text: subtitle, type: 'secondary' },
          }),
        ]),
      }),
      actions.length
        ? makeNode(create, 'Flex', {
            name: '操作按钮',
            style: {
              layout: 'flex',
              direction: 'row',
              align: 'center',
              gap: 8,
              width: 'auto',
              padding: '0px',
            },
            children: compact(actions),
          })
        : undefined,
    ]),
  })
}

function sampleCellValue(
  field: AiParsedField,
  rowIndex: number
): string | number {
  if (field.type === 'InputNumber') return (rowIndex + 1) * 12800
  if (field.type === 'DatePicker')
    return `2026-0${rowIndex + 1}-1${rowIndex + 2}`
  if (field.type === 'Select') {
    const opts = (field.props?.options as { label: string }[] | undefined) ?? []
    if (opts.length) return opts[rowIndex % opts.length].label
    return rowIndex === 0 ? '进行中' : '已完成'
  }
  if (field.type === 'Switch') return rowIndex === 0 ? '启用' : '停用'
  if (field.type === 'Rate') return 5 - (rowIndex % 2)
  return `${field.label}示例 ${rowIndex + 1}`
}

function buildRemoteMaterialNodes(
  create: NodeFactory,
  materialTypes: string[]
): ComponentSchema[] {
  return compact(materialTypes.map((type) => makeNode(create, type)))
}

function buildTablePlan(
  create: NodeFactory,
  intent: ParsedPromptIntent,
  description: string
) {
  const queryId = `ai_${intent.subject.length}_${Date.now().toString(36).slice(-4)}`
  const dsId = `ds-${queryId}`
  const actRefreshId = `act-refresh-${queryId}`
  const actCreateId = `act-create-${queryId}`

  const sampleRows = [0, 1, 2, 3].map((rowIndex) => {
    const row: Record<string, unknown> = { id: String(rowIndex + 1) }
    for (const field of intent.fields) {
      row[field.key] = sampleCellValue(field, rowIndex)
    }
    return row
  })

  const dataSources: DataSourceSchema[] = [
    {
      id: dsId,
      name: `${intent.subject}示例数据源`,
      type: 'static',
      config: { value: { type: 'value', value: sampleRows } },
    },
  ]
  const queries: QuerySchema[] = [
    {
      id: queryId,
      name: `${intent.subject}列表查询`,
      dataSourceId: dsId,
      trigger: 'pageLoad',
    },
  ]
  const actions: ActionSchema[] = [
    {
      id: actRefreshId,
      name: `刷新${intent.subject}列表`,
      type: 'runQuery',
      params: { query: { type: 'value', value: queryId } },
    },
    {
      id: actCreateId,
      name: `新建${intent.subject}提示`,
      type: 'showMessage',
      params: {
        type: { type: 'value', value: 'info' },
        content: { type: 'value', value: `已触发新建${intent.subject}操作` },
      },
    },
  ]

  const filterFields = intent.fields.slice(0, 3)
  const metricSection = intent.hasMetrics
    ? makeNode(create, 'Grid', {
        name: '顶部统计指标',
        style: { layout: 'grid', columns: 3, gap: 16, padding: '0px' },
        children: compact([
          makeNode(create, 'Card', {
            props: { title: `总${intent.subject}数`, bordered: true },
            children: compact([
              makeNode(create, 'Statistic', {
                props: { title: '记录总数', suffix: '条' },
                bindings: { value: `len(queries.${queryId}.data)` },
              }),
            ]),
          }),
          makeNode(create, 'Card', {
            props: { title: '今日新增', bordered: true },
            children: compact([
              makeNode(create, 'Statistic', {
                props: { title: '较昨日 +12%', value: '18', suffix: '条' },
              }),
            ]),
          }),
          makeNode(create, 'Card', {
            props: { title: '查询状态', bordered: true },
            children: compact([
              makeNode(create, 'Statistic', {
                props: { title: '数据同步' },
                bindings: {
                  value: `queries.${queryId}.loading ? '加载中' : '已就绪'`,
                },
              }),
            ]),
          }),
        ]),
      })
    : undefined

  const filterCard = intent.hasFilters
    ? makeNode(create, 'Card', {
        name: '筛选条件卡片',
        props: { title: '', bordered: true },
        children: compact([
          makeNode(create, 'Flex', {
            name: '筛选栏',
            style: {
              layout: 'flex',
              direction: 'row',
              wrap: true,
              align: 'center',
              gap: 12,
              padding: '0px',
            },
            children: compact([
              ...filterFields.map((field) =>
                makeNode(
                  create,
                  field.type === 'Textarea' ? 'Input' : field.type,
                  {
                    name: `${field.label}筛选`,
                    props: {
                      ...field.props,
                      placeholder: `按${field.label}筛选`,
                    },
                    style: { width: 200 },
                  }
                )
              ),
              makeNode(create, 'Button', {
                name: '查询按钮',
                props: {
                  text: '查询',
                  icon: 'i-lucide:search',
                  type: 'primary',
                },
                events: [{ name: 'click', actions: [actRefreshId] }],
              }),
              makeNode(create, 'Button', {
                name: '重置按钮',
                props: { text: '重置', type: 'default' },
              }),
            ]),
          }),
        ]),
      })
    : undefined

  const tableCard = makeNode(create, 'Card', {
    name: '数据列表卡片',
    props: {
      title: `${intent.subject}列表`,
      extra: `数据源：${queryId}`,
      bordered: true,
    },
    children: compact([
      makeNode(create, 'Table', {
        name: `${intent.subject}表格`,
        props: {
          rowKey: 'id',
          pagination: false,
          columns: intent.fields.map((field) => ({
            title: field.label,
            dataIndex: field.key,
            key: field.key,
          })),
          dataSource: sampleRows,
        },
        bindings: { dataSource: `queries.${queryId}.data` },
      }),
    ]),
  })

  const components = compact([
    makeNode(create, 'Flex', {
      name: '页面根容器',
      style: PAGE_CONTAINER_STYLE,
      children: compact([
        createHeader(create, intent.title, description, [
          makeNode(create, 'Button', {
            name: '刷新按钮',
            props: {
              text: '刷新',
              icon: 'i-lucide:refresh-cw',
              type: 'default',
            },
            events: [{ name: 'click', actions: [actRefreshId] }],
          }),
          makeNode(create, 'Button', {
            name: '新建按钮',
            props: {
              text: `新建${intent.subject}`,
              icon: 'i-lucide:plus',
              type: 'primary',
            },
            events: [{ name: 'click', actions: [actCreateId] }],
          }),
        ]),
        metricSection,
        ...buildRemoteMaterialNodes(create, intent.mentionedMaterials),
        filterCard,
        tableCard,
      ]),
    }),
  ])

  return { components, dataSources, queries, actions }
}

function buildFormPlan(
  create: NodeFactory,
  intent: ParsedPromptIntent,
  description: string
) {
  const varName = `aiForm_${Date.now().toString(36).slice(-4)}`
  const actSubmitId = `act-submit-${varName}`
  const actResetId = `act-reset-${varName}`

  const variables: VariableSchema[] = [
    {
      id: `var-${varName}`,
      name: varName,
      type: 'json',
      scope: 'page',
      initial: { type: 'value', value: {} },
    },
  ]
  const actions: ActionSchema[] = [
    {
      id: actSubmitId,
      name: `提交${intent.title}`,
      type: 'showMessage',
      params: {
        type: { type: 'value', value: 'success' },
        content: { type: 'value', value: `${intent.title}已提交成功` },
      },
    },
    {
      id: actResetId,
      name: `重置${intent.title}`,
      type: 'setVariables',
      params: {
        values: { type: 'value', value: { [varName]: {} } },
      },
    },
  ]

  const formCols = intent.isLoginLike ? 1 : Math.min(intent.columns, 3)
  const formItems = compact(
    intent.fields.map((field) => {
      const span =
        formCols > 1 && (field.type === 'Textarea' || field.type === 'Upload')
          ? formCols
          : undefined
      return makeNode(create, 'FormItem', {
        name: `${field.label}表单项`,
        props: {
          label: field.type === 'Checkbox' ? '' : field.label,
          name: field.key,
          required: Boolean(field.required && field.type !== 'Checkbox'),
        },
        style: span ? { width: '100%', span } : { width: '100%' },
        children: compact([
          makeNode(create, field.type, {
            name: field.label,
            props: { ...field.props, name: field.key },
          }),
        ]),
      })
    })
  )

  const fieldsContainer =
    formCols > 1
      ? makeNode(create, 'Grid', {
          name: '表单多列网格',
          style: { layout: 'grid', columns: formCols, gap: 16, padding: '0px' },
          children: formItems,
        })
      : makeNode(create, 'Flex', {
          name: '表单字段列',
          style: {
            layout: 'flex',
            direction: 'column',
            gap: 12,
            padding: '0px',
          },
          children: formItems,
        })

  const formNode = makeNode(create, 'Form', {
    name: `${intent.title}表单`,
    props: { layout: 'vertical' },
    bindings: { model: `variables.${varName}` },
    events: [{ name: 'finish', actions: [actSubmitId] }],
    style: { layout: 'flex', direction: 'column', gap: 16, padding: '8px' },
    children: compact([
      fieldsContainer,
      makeNode(create, 'Flex', {
        name: '表单操作栏',
        style: {
          layout: 'flex',
          direction: 'row',
          justify: intent.isLoginLike ? 'center' : 'end',
          gap: 10,
          padding: '0px',
        },
        children: compact([
          intent.isLoginLike
            ? undefined
            : makeNode(create, 'Button', {
                name: '重置按钮',
                props: { text: '重置', type: 'default' },
                events: [{ name: 'click', actions: [actResetId] }],
              }),
          makeNode(create, 'Button', {
            name: '提交按钮',
            props: {
              text: intent.isLoginLike ? intent.title : '提交保存',
              type: 'primary',
              block: intent.isLoginLike,
              htmlType: 'submit',
            },
          }),
        ]),
      }),
    ]),
  })

  const cardNode = makeNode(create, 'Card', {
    name: '表单卡片',
    props: { title: intent.title, bordered: true },
    style: intent.isLoginLike
      ? { width: 440, margin: '40px auto' }
      : { width: '100%' },
    children: compact([formNode]),
  })

  const components = compact([
    makeNode(create, 'Flex', {
      name: '页面根容器',
      style: PAGE_CONTAINER_STYLE,
      children: compact([
        intent.isLoginLike
          ? undefined
          : createHeader(create, intent.title, description),
        ...buildRemoteMaterialNodes(create, intent.mentionedMaterials),
        cardNode,
      ]),
    }),
  ])

  return { components, variables, actions }
}

function buildDashboardPlan(
  create: NodeFactory,
  intent: ParsedPromptIntent,
  description: string
) {
  const cols = Math.max(2, Math.min(intent.metrics.length, intent.columns))
  const metricCards = compact(
    intent.metrics.map((metric) =>
      makeNode(create, 'Card', {
        name: `${metric.label}卡片`,
        props: { title: metric.label, bordered: true },
        children: compact([
          makeNode(create, 'Statistic', {
            name: metric.label,
            props: {
              title: metric.label,
              value: metric.props?.value ?? '12,800',
              suffix: metric.props?.suffix,
            },
          }),
        ]),
      })
    )
  )

  const progressGrid = makeNode(create, 'Grid', {
    name: '目标进度与状态',
    style: { layout: 'grid', columns: 2, gap: 16, padding: '0px' },
    children: compact([
      makeNode(create, 'Card', {
        name: '目标完成度卡片',
        props: { title: '阶段目标达成度', bordered: true },
        children: compact([
          makeNode(create, 'Flex', {
            style: {
              layout: 'flex',
              direction: 'column',
              gap: 12,
              padding: '0px',
            },
            children: compact([
              makeNode(create, 'Text', {
                props: {
                  text: `${intent.subject}季度 KPI 进度`,
                  type: 'secondary',
                },
              }),
              makeNode(create, 'Progress', {
                props: { percent: 82, status: 'active' },
              }),
              makeNode(create, 'Text', {
                props: { text: 'SLA 稳定性指标', type: 'secondary' },
              }),
              makeNode(create, 'Progress', {
                props: { percent: 96, status: 'success' },
              }),
            ]),
          }),
        ]),
      }),
      makeNode(create, 'Card', {
        name: '运行洞察卡片',
        props: { title: '智能监控摘要', bordered: true },
        children: compact([
          makeNode(create, 'Flex', {
            style: {
              layout: 'flex',
              direction: 'column',
              gap: 10,
              padding: '0px',
            },
            children: compact([
              makeNode(create, 'Alert', {
                props: {
                  message: `${intent.subject}核心指标运行平稳，转化表现高于周均值 8.4%`,
                  type: 'success',
                  showIcon: true,
                },
              }),
              makeNode(create, 'Alert', {
                props: {
                  message:
                    '可在「物料中心」一键注册环形 KPI 等可视化物料拖入此看板',
                  type: 'info',
                  showIcon: true,
                },
              }),
            ]),
          }),
        ]),
      }),
    ]),
  })

  const detailTable = makeNode(create, 'Card', {
    name: '指标明细卡片',
    props: { title: '指标明细台账', bordered: true },
    children: compact([
      makeNode(create, 'Table', {
        name: '指标明细表',
        props: {
          rowKey: 'id',
          pagination: false,
          columns: [
            { title: '指标名称', dataIndex: 'metric', key: 'metric' },
            { title: '当前数值', dataIndex: 'value', key: 'value' },
            { title: '环比变化', dataIndex: 'delta', key: 'delta' },
            { title: '健康状态', dataIndex: 'status', key: 'status' },
          ],
          dataSource: intent.metrics.map((m, i) => ({
            id: String(i + 1),
            metric: m.label,
            value: `${m.props?.value ?? '0'}${m.props?.suffix ?? ''}`,
            delta: `+${((i + 1) * 2.4).toFixed(1)}%`,
            status: '正常',
          })),
        },
      }),
    ]),
  })

  const components = compact([
    makeNode(create, 'Flex', {
      name: '页面根容器',
      style: PAGE_CONTAINER_STYLE,
      children: compact([
        createHeader(create, intent.title, description, [
          makeNode(create, 'Button', {
            name: '刷新按钮',
            props: {
              text: '刷新看板',
              icon: 'i-lucide:refresh-cw',
              type: 'primary',
            },
          }),
        ]),
        makeNode(create, 'Grid', {
          name: '核心 KPI 指标网格',
          style: { layout: 'grid', columns: cols, gap: 16, padding: '0px' },
          children: metricCards,
        }),
        ...buildRemoteMaterialNodes(create, intent.mentionedMaterials),
        progressGrid,
        detailTable,
      ]),
    }),
  ])

  return { components }
}

function buildDetailPlan(
  create: NodeFactory,
  intent: ParsedPromptIntent,
  description: string
) {
  const detailItems = compact(
    intent.fields.map((field, index) =>
      makeNode(create, 'Flex', {
        name: `${field.label}信息项`,
        style: {
          layout: 'flex',
          direction: 'column',
          gap: 4,
          padding: '10px 12px',
          borderRadius: 6,
          borderWidth: 1,
          borderColor: 'rgb(var(--w-border-secondary))',
        },
        children: compact([
          makeNode(create, 'Text', {
            props: { text: field.label, type: 'secondary' },
          }),
          makeNode(create, 'Text', {
            props: {
              text: String(sampleCellValue(field, index)),
              strong: true,
            },
          }),
        ]),
      })
    )
  )

  const components = compact([
    makeNode(create, 'Flex', {
      name: '页面根容器',
      style: PAGE_CONTAINER_STYLE,
      children: compact([
        createHeader(create, intent.title, description, [
          makeNode(create, 'Tag', {
            props: { text: '审批通过', color: 'success' },
          }),
          makeNode(create, 'Button', {
            props: {
              text: '编辑信息',
              icon: 'i-lucide:pencil',
              type: 'primary',
            },
          }),
        ]),
        ...buildRemoteMaterialNodes(create, intent.mentionedMaterials),
        makeNode(create, 'Card', {
          name: '基本信息卡片',
          props: { title: '基本信息', bordered: true },
          children: compact([
            makeNode(create, 'Grid', {
              name: '详情字段网格',
              style: {
                layout: 'grid',
                columns: Math.min(3, Math.max(2, intent.columns)),
                gap: 12,
                padding: '0px',
              },
              children: detailItems,
            }),
          ]),
        }),
      ]),
    }),
  ])

  return { components }
}

function buildLandingPlan(
  create: NodeFactory,
  intent: ParsedPromptIntent,
  description: string
) {
  const features = [
    {
      title: '可视化编排',
      desc: '拖拽式多布局画布，实时对齐参考线与多端断点预览。',
    },
    {
      title: '动态物料热加载',
      desc: '支持 ESM / Global / 在线代码物料注册，防重复加载与容错重试。',
    },
    {
      title: '自然语言生成',
      desc: '一句话输出完整 Schema、数据源与交互动作，即刻继续微调。',
    },
  ]

  const components = compact([
    makeNode(create, 'Flex', {
      name: '页面根容器',
      style: PAGE_CONTAINER_STYLE,
      children: compact([
        makeNode(create, 'Card', {
          name: '首屏主视觉卡片',
          props: { title: '', bordered: true },
          style: { padding: '24px' },
          children: compact([
            makeNode(create, 'Flex', {
              style: {
                layout: 'flex',
                direction: 'column',
                align: 'center',
                gap: 12,
                padding: '16px',
              },
              children: compact([
                makeNode(create, 'Tag', {
                  props: { text: 'Schema v3 Engine', color: 'processing' },
                }),
                makeNode(create, 'Title', {
                  props: { text: intent.title, level: 2 },
                  style: { textAlign: 'center' },
                }),
                makeNode(create, 'Paragraph', {
                  props: { text: description },
                  style: { textAlign: 'center', maxWidth: 560 },
                }),
                makeNode(create, 'Flex', {
                  style: {
                    layout: 'flex',
                    direction: 'row',
                    gap: 10,
                    width: 'auto',
                    padding: '0px',
                  },
                  children: compact([
                    makeNode(create, 'Button', {
                      props: {
                        text: '立即开始',
                        type: 'primary',
                        size: 'large',
                      },
                    }),
                    makeNode(create, 'Button', {
                      props: {
                        text: '查看文档',
                        type: 'default',
                        size: 'large',
                      },
                    }),
                  ]),
                }),
              ]),
            }),
          ]),
        }),
        makeNode(create, 'Grid', {
          name: '特性卡片网格',
          style: {
            layout: 'grid',
            columns: intent.columns,
            gap: 16,
            padding: '0px',
          },
          children: compact(
            features.map((feat) =>
              makeNode(create, 'Card', {
                name: feat.title,
                props: { title: feat.title, bordered: true, hoverable: true },
                children: compact([
                  makeNode(create, 'Paragraph', {
                    props: { text: feat.desc },
                  }),
                ]),
              })
            )
          ),
        }),
        ...buildRemoteMaterialNodes(create, intent.mentionedMaterials),
      ]),
    }),
  ])

  return { components }
}

function buildSectionPlan(create: NodeFactory, intent: ParsedPromptIntent) {
  if (intent.mentionedMaterials.length) {
    return {
      components: buildRemoteMaterialNodes(create, intent.mentionedMaterials),
    }
  }
  if (intent.hasMetrics) {
    return {
      components: compact([
        makeNode(create, 'Grid', {
          name: '新增统计指标区',
          style: {
            layout: 'grid',
            columns: Math.min(4, intent.metrics.length),
            gap: 16,
            padding: '0px',
          },
          children: compact(
            intent.metrics.map((metric) =>
              makeNode(create, 'Card', {
                props: { title: metric.label, bordered: true },
                children: compact([
                  makeNode(create, 'Statistic', {
                    props: {
                      title: metric.label,
                      value: metric.props?.value ?? '1,280',
                      suffix: metric.props?.suffix,
                    },
                  }),
                ]),
              })
            )
          ),
        }),
      ]),
    }
  }
  return {
    components: compact([
      makeNode(create, 'Card', {
        name: `${intent.subject}区块`,
        props: { title: `${intent.subject}信息`, bordered: true },
        children: compact([
          makeNode(create, 'Grid', {
            style: {
              layout: 'grid',
              columns: intent.columns,
              gap: 12,
              padding: '0px',
            },
            children: compact(
              intent.fields.map((field) =>
                makeNode(create, field.type, {
                  name: field.label,
                  props: {
                    ...field.props,
                    placeholder: `请输入${field.label}`,
                  },
                })
              )
            ),
          }),
        ]),
      }),
    ]),
  }
}

/**
 * 本地语义引擎：根据自然语言生成完整、可直接运行的低代码 Schema 方案
 */
export function generateLocalAiPlan(
  prompt: string,
  createNode: NodeFactory
): LowCodeAiPlan {
  const intent = parsePromptIntent(prompt)
  const previewText = prompt.trim()
  const description = `基于「${previewText.slice(0, 32)}${previewText.length > 32 ? '…' : ''}」智能生成，支持继续可视化编辑`

  let built: {
    components: ComponentSchema[]
    dataSources?: DataSourceSchema[]
    queries?: QuerySchema[]
    variables?: VariableSchema[]
    actions?: ActionSchema[]
  }

  switch (intent.kind) {
    case 'dashboard':
      built = buildDashboardPlan(createNode, intent, description)
      break
    case 'form':
      built = buildFormPlan(createNode, intent, description)
      break
    case 'detail':
      built = buildDetailPlan(createNode, intent, description)
      break
    case 'landing':
      built = buildLandingPlan(createNode, intent, description)
      break
    case 'section':
      built = buildSectionPlan(createNode, intent)
      break
    default:
      built = buildTablePlan(createNode, intent, description)
      break
  }

  const activeFields =
    intent.kind === 'dashboard' ? intent.metrics : intent.fields
  const highlights = [
    `场景识别：${KIND_LABELS[intent.kind]}（${intent.columns} 列响应式栅格）`,
    `字段/指标：${activeFields.map((f) => f.label).join('、') || '通用结构'}`,
  ]
  if (built.queries?.length) {
    highlights.push(
      `已自动生成数据源与查询（${built.queries.map((q) => q.id).join(', ')}）并绑定表格`
    )
  }
  if (built.variables?.length) {
    highlights.push(`已自动生成表单模型变量与提交/重置动作`)
  }
  if (intent.mentionedMaterials.length) {
    highlights.push(
      `已自动编排远程物料：${intent.mentionedMaterials.join('、')}`
    )
  }

  return {
    id: createNodeId('ai-plan'),
    engine: 'local',
    kind: intent.kind,
    title: intent.title,
    summary: `已按「${KIND_LABELS[intent.kind]}」生成 ${built.components.length} 个根节点与 ${activeFields.length} 个字段/指标`,
    prompt: previewText,
    components: built.components,
    dataSources: built.dataSources,
    queries: built.queries,
    variables: built.variables,
    actions: built.actions,
    fields: activeFields,
    highlights,
    warnings: intent.warnings,
  }
}
