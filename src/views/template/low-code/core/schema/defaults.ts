import { SCHEMA_VERSION } from './types'
import type { ApplicationSchema, ComponentSchema } from './types'

interface NodeOptions {
  name?: string
  props?: Record<string, unknown>
  style?: ComponentSchema['style']
  bindings?: Record<string, string>
  events?: ComponentSchema['events']
  condition?: ComponentSchema['condition']
  children?: ComponentSchema[]
}

let seq = 0
function nid(prefix: string) {
  seq += 1
  return `${prefix.toLowerCase()}-${seq.toString(36)}`
}

function make(type: string, options: NodeOptions = {}): ComponentSchema {
  return {
    id: nid(type),
    type,
    name: options.name,
    props: options.props,
    bindings: options.bindings,
    events: options.events,
    condition: options.condition,
    style: options.style,
    children: options.children,
  }
}

const DEMO_USERS = [
  {
    id: '1',
    name: '陈明轩',
    role: '管理员',
    department: '平台研发部',
    status: '启用',
    createdAt: '2026-01-12',
  },
  {
    id: '2',
    name: '林知夏',
    role: '编辑',
    department: '产品设计部',
    status: '启用',
    createdAt: '2026-02-03',
  },
  {
    id: '3',
    name: '周予安',
    role: '访客',
    department: '商业运营部',
    status: '停用',
    createdAt: '2026-02-18',
  },
  {
    id: '4',
    name: '许清禾',
    role: '编辑',
    department: '数据增长部',
    status: '启用',
    createdAt: '2026-03-05',
  },
]

function createDemoPageComponents(): ComponentSchema[] {
  seq = 0
  return [
    make('Flex', {
      name: '页面根容器',
      style: {
        layout: 'flex',
        direction: 'column',
        gap: 16,
        padding: '24px',
        minHeight: 860,
      },
      children: [
        make('Flex', {
          name: '顶部标题栏',
          style: {
            layout: 'flex',
            direction: 'row',
            justify: 'between',
            align: 'center',
            gap: 12,
          },
          children: [
            make('Flex', {
              name: '标题文案',
              style: { layout: 'flex', direction: 'column', gap: 4 },
              children: [
                make('Title', {
                  name: '页面标题',
                  props: { text: '运营数据控制台', level: 3 },
                }),
                make('Text', {
                  name: '副标题',
                  props: {
                    text: '基于 Schema v3 驱动的低代码工作台，支持实时表达式绑定、动态物料与 AI 生成',
                    type: 'secondary',
                  },
                }),
              ],
            }),
            make('Flex', {
              name: '操作按钮组',
              style: {
                layout: 'flex',
                direction: 'row',
                align: 'center',
                gap: 8,
                width: 'auto',
              },
              children: [
                make('Button', {
                  name: '刷新按钮',
                  props: {
                    text: '刷新数据',
                    icon: 'i-lucide:refresh-cw',
                    type: 'default',
                  },
                  events: [{ name: 'click', actions: ['act-load-users'] }],
                }),
                make('Button', {
                  name: '提示按钮',
                  props: {
                    text: '发送通知',
                    icon: 'i-lucide:bell',
                    type: 'primary',
                  },
                  events: [{ name: 'click', actions: ['act-notify-success'] }],
                }),
              ],
            }),
          ],
        }),
        make('Grid', {
          name: '核心指标区',
          style: { layout: 'grid', columns: 3, gap: 16 },
          children: [
            make('Card', {
              name: '用户总数卡片',
              props: { title: '用户总数', bordered: true },
              children: [
                make('Statistic', {
                  name: '总用户数',
                  props: { title: '平台成员', suffix: '人' },
                  bindings: { value: 'len(queries.users.data)' },
                }),
              ],
            }),
            make('Card', {
              name: '启用成员卡片',
              props: { title: '启用成员', bordered: true },
              children: [
                make('Statistic', {
                  name: '启用用户数',
                  props: { title: '活跃状态', suffix: '人' },
                  bindings: {
                    value:
                      "(queries.users.data || []).filter(item => item.status === '启用').length",
                  },
                }),
              ],
            }),
            make('Card', {
              name: '查询状态卡片',
              props: { title: '数据源状态', bordered: true },
              children: [
                make('Statistic', {
                  name: '同步状态',
                  props: { title: '当前连接' },
                  bindings: {
                    value:
                      "queries.users.loading ? '同步中' : (queries.users.error ? '异常' : '正常')",
                  },
                }),
              ],
            }),
          ],
        }),
        make('Card', {
          name: '快速录入卡片',
          props: { title: '新增成员', bordered: true },
          style: { width: '100%' },
          children: [
            make('Form', {
              name: '成员录入表单',
              bindings: { model: 'variables.form' },
              props: { layout: 'vertical' },
              events: [{ name: 'finish', actions: ['act-submit-flow'] }],
              children: [
                make('Grid', {
                  name: '表单两列布局',
                  style: {
                    layout: 'grid',
                    columns: 2,
                    gap: 16,
                    padding: '0px',
                  },
                  children: [
                    make('FormItem', {
                      name: '姓名字段',
                      props: {
                        label: '成员姓名',
                        name: 'username',
                        required: true,
                      },
                      children: [
                        make('Input', {
                          name: '姓名输入框',
                          props: {
                            name: 'username',
                            placeholder: '请输入成员姓名',
                          },
                        }),
                      ],
                    }),
                    make('FormItem', {
                      name: '角色字段',
                      props: { label: '角色权限', name: 'role' },
                      children: [
                        make('Select', {
                          name: '角色下拉',
                          props: {
                            name: 'role',
                            placeholder: '请选择角色',
                            options: [
                              { label: '管理员', value: 'admin' },
                              { label: '编辑', value: 'editor' },
                              { label: '访客', value: 'guest' },
                            ],
                          },
                        }),
                      ],
                    }),
                  ],
                }),
                make('Flex', {
                  name: '表单操作栏',
                  style: {
                    layout: 'flex',
                    direction: 'row',
                    justify: 'end',
                    gap: 8,
                    padding: '0px',
                  },
                  children: [
                    make('Button', {
                      name: '重置按钮',
                      props: { text: '重置', type: 'default' },
                      events: [{ name: 'click', actions: ['act-reset-form'] }],
                    }),
                    make('Button', {
                      name: '提交按钮',
                      props: {
                        text: '提交保存',
                        type: 'primary',
                        htmlType: 'submit',
                      },
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        make('Card', {
          name: '成员列表卡片',
          props: { title: '成员目录', extra: '数据源：users', bordered: true },
          children: [
            make('Table', {
              name: '成员表格',
              props: {
                rowKey: 'id',
                showToolbar: false,
                pagination: false,
                columns: [
                  { title: '姓名', dataIndex: 'name', key: 'name' },
                  { title: '部门', dataIndex: 'department', key: 'department' },
                  { title: '角色', dataIndex: 'role', key: 'role' },
                  {
                    title: '状态',
                    dataIndex: 'status',
                    key: 'status',
                    renderType: 'tag',
                  },
                  {
                    title: '加入日期',
                    dataIndex: 'createdAt',
                    key: 'createdAt',
                  },
                ],
                rowActions: [
                  { key: 'view', label: '查看' },
                  { key: 'delete', label: '移除', danger: true },
                ],
              },
              bindings: { dataSource: 'queries.users.data' },
              events: [
                {
                  name: 'rowAction',
                  actions: [],
                  flow: [
                    {
                      id: 'demo-flow-cond',
                      type: 'condition',
                      title: '判断行操作类型',
                      enabled: true,
                      config: {
                        mode: 'expression',
                        expression: "$event.action === 'delete'",
                      },
                      trueBranch: [
                        {
                          id: 'demo-flow-confirm',
                          type: 'confirm',
                          title: '二次确认移除成员',
                          enabled: true,
                          config: {
                            title: '确认移除成员「{{$event.record.name}}」？',
                            content: '演示事件流分支：点击确定将触发成功提示。',
                            okText: '确认移除',
                            cancelText: '取消',
                            okType: 'danger',
                          },
                          okBranch: [
                            {
                              id: 'demo-flow-del-msg',
                              type: 'showMessage',
                              title: '反馈移除成功',
                              enabled: true,
                              config: {
                                type: 'success',
                                content: '已模拟移除：{{$event.record.name}}',
                              },
                            },
                          ],
                          cancelBranch: [],
                        },
                      ],
                      falseBranch: [
                        {
                          id: 'demo-flow-view-notice',
                          type: 'showNotification',
                          title: '展示成员摘要',
                          enabled: true,
                          config: {
                            type: 'info',
                            title: '成员：{{$event.record.name}}',
                            description:
                              '{{$event.record.department}} · {{$event.record.role}}（{{$event.record.status}}）',
                          },
                        },
                      ],
                    },
                  ],
                },
              ],
            }),
          ],
        }),
      ],
    }),
  ]
}

/**
 * 创建默认示例应用 Schema（v3.0.0）
 */
export function createDefaultApplication(): ApplicationSchema {
  return {
    version: SCHEMA_VERSION,
    app: {
      id: 'low-code-demo',
      name: '低代码设计工坊',
      description: 'Schema v3 驱动的可视化应用构建示例',
      version: '1.0.0',
    },
    pages: [
      {
        id: 'page-home',
        name: '运营看板',
        path: '/',
        components: createDemoPageComponents(),
      },
    ],
    dataSources: [
      {
        id: 'ds-users',
        name: '成员静态数据',
        type: 'static',
        config: {
          value: { type: 'value', value: DEMO_USERS },
        },
      },
      {
        id: 'ds-todos',
        name: 'Todo REST 示例',
        type: 'rest',
        config: {
          url: 'https://jsonplaceholder.typicode.com/todos',
          method: 'GET',
          timeout: 10000,
        },
      },
    ],
    queries: [
      {
        id: 'users',
        name: '成员列表查询',
        dataSourceId: 'ds-users',
        trigger: 'pageLoad',
      },
      {
        id: 'todos',
        name: '待办列表查询',
        dataSourceId: 'ds-todos',
        trigger: 'manual',
        params: {
          _limit: { type: 'value', value: 10 },
        },
      },
    ],
    actions: [
      {
        id: 'act-notify-success',
        name: '成功提示',
        type: 'showMessage',
        params: {
          type: { type: 'value', value: 'success' },
          content: { type: 'value', value: '操作已成功执行' },
        },
      },
      {
        id: 'act-notify-form-error',
        name: '校验提醒',
        type: 'showMessage',
        params: {
          type: { type: 'value', value: 'warning' },
          content: { type: 'value', value: '请先填写必填字段' },
        },
      },
      {
        id: 'act-reset-form',
        name: '重置表单',
        type: 'setVariables',
        params: {
          values: { type: 'value', value: { form: {} } },
        },
      },
      {
        id: 'act-count-up',
        name: '提交计数 +1',
        type: 'setVariables',
        params: {
          values: {
            type: 'expression',
            value: '{ count: (variables.count || 0) + 1 }',
          },
        },
      },
      {
        id: 'act-load-users',
        name: '刷新成员查询',
        type: 'runQuery',
        params: {
          query: { type: 'value', value: 'users' },
        },
      },
      {
        id: 'act-submit-flow',
        name: '执行提交流程',
        type: 'runWorkflow',
        params: {
          workflow: { type: 'value', value: 'wf-submit' },
        },
      },
    ],
    workflows: [
      {
        id: 'wf-submit',
        name: '表单提交流程',
        description: '校验表单字段并更新提交计数',
        trigger: { type: 'manual' },
        steps: [
          {
            id: 'step-check',
            type: 'condition',
            condition: 'variables.form && variables.form.username',
            // eslint-disable-next-line unicorn/no-thenable
            then: [
              {
                id: 'step-success',
                type: 'action',
                action: 'act-notify-success',
              },
              { id: 'step-count', type: 'action', action: 'act-count-up' },
            ],
            else: [
              {
                id: 'step-warn',
                type: 'action',
                action: 'act-notify-form-error',
              },
            ],
          },
        ],
      },
      {
        id: 'wf-refresh',
        name: '批量刷新数据',
        description: '并行触发所有查询刷新',
        trigger: { type: 'manual' },
        steps: [
          {
            id: 'step-parallel',
            type: 'parallel',
            steps: [
              { id: 'step-users', type: 'action', action: 'act-load-users' },
            ],
          },
        ],
      },
    ],
    variables: [
      {
        id: 'var-form',
        name: 'form',
        type: 'json',
        scope: 'page',
        initial: { type: 'value', value: {} },
      },
      {
        id: 'var-count',
        name: 'count',
        type: 'number',
        scope: 'page',
        initial: { type: 'value', value: 0 },
      },
    ],
    theme: {
      primaryColor: '#1677ff',
      borderRadius: 8,
      mode: 'light',
    },
    permissions: {
      roles: [
        {
          id: 'admin',
          name: '管理员',
          permissions: [
            { resource: 'app:low-code-demo', actions: ['read', 'edit'] },
          ],
        },
        {
          id: 'viewer',
          name: '访客',
          permissions: [{ resource: 'app:low-code-demo', actions: ['read'] }],
        },
      ],
      pages: {},
    },
  }
}
