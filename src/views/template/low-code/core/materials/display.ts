import {
  Alert,
  Avatar,
  Badge,
  Divider,
  Empty,
  Image,
  Progress,
  Statistic,
  Tag,
  TypographyParagraph,
  TypographyText,
  TypographyTitle,
} from 'antdv-next'
import { defineAsyncComponent, defineComponent, h } from 'vue'
import type { Component } from 'vue'
import {
  colorField,
  columnsField,
  jsonField,
  numberField,
  selectField,
  switchField,
  textField,
  textareaField,
} from './helpers'
import type { ComponentDefinition } from '../schema/types'

function forward(name: string, component: Component) {
  return defineComponent({
    name,
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => h(component, attrs, slots)
    },
  })
}

function textForward(name: string, component: Component) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: {
      text: { type: [String, Number], default: '' },
      type: { type: String, default: undefined },
      level: { type: [Number, String], default: undefined },
      ellipsis: { type: [Boolean, Object], default: false },
      ellipsisRows: { type: Number, default: undefined },
    },
    setup(props, { attrs }) {
      return () => {
        const extra: Record<string, unknown> = {}
        if (
          props.type &&
          props.type !== 'default' &&
          props.type !== 'regular'
        ) {
          extra.type = props.type
        }
        if (props.level !== undefined) extra.level = Number(props.level)
        if (props.ellipsis) {
          extra.ellipsis = props.ellipsisRows
            ? { rows: props.ellipsisRows }
            : true
        }
        return h(
          component,
          { ...attrs, ...extra },
          {
            default: () => props.text,
          }
        )
      }
    },
  })
}

function slotTextForward(name: string, component: Component) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: { text: { type: [String, Number], default: '' } },
    setup(props, { attrs }) {
      return () =>
        h(component, attrs, {
          default: () => props.text || undefined,
        })
    },
  })
}

const ImageRenderer = forward('LcImage', Image)

const AvatarRenderer = defineComponent({
  name: 'LcAvatar',
  inheritAttrs: false,
  props: { text: { type: String, default: '' } },
  setup(props, { attrs }) {
    return () =>
      h(Avatar, attrs, {
        default: () => (attrs.src ? undefined : props.text),
      })
  },
})

const TagRenderer = slotTextForward('LcTag', Tag)
const BadgeRenderer = forward('LcBadge', Badge)
const TextRenderer = textForward('LcText', TypographyText)
const TitleRenderer = textForward('LcTitle', TypographyTitle)
const ParagraphRenderer = textForward('LcParagraph', TypographyParagraph)
const AlertRenderer = forward('LcAlert', Alert)
const ProgressRenderer = forward('LcProgress', Progress)
const StatisticRenderer = forward('LcStatistic', Statistic)
const DividerRenderer = slotTextForward('LcDivider', Divider)
const EmptyRenderer = forward('LcEmpty', Empty)

const TableRenderer = defineAsyncComponent(async () => {
  const module = await import('antdv-next')
  return forward('LcTable', module.Table)
})

export const displayMaterialDefinitions: ComponentDefinition[] = [
  {
    type: 'Text',
    title: '文本',
    description: '行内文本展示',
    category: '展示',
    icon: 'i-lucide:type',
    kind: 'leaf',
    props: [
      textareaField('text', '文本内容'),
      selectField('type', '语义类型', [
        { label: '默认', value: 'default' },
        { label: '次要', value: 'secondary' },
        { label: '成功', value: 'success' },
        { label: '警告', value: 'warning' },
        { label: '危险', value: 'danger' },
      ]),
      switchField('strong', '加粗'),
      switchField('italic', '斜体'),
      switchField('underline', '下划线'),
      switchField('delete', '删除线'),
    ],
    events: [{ name: 'click', label: '点击' }],
    defaultProps: { text: '文本内容', type: 'default', strong: false },
    defaultStyle: { width: 'auto' },
    renderer: TextRenderer,
  },
  {
    type: 'Title',
    title: '标题',
    description: '分级页面与区块标题',
    category: '展示',
    icon: 'i-lucide:heading',
    kind: 'leaf',
    props: [
      textareaField('text', '标题内容'),
      numberField('level', '标题级别', { min: 1, max: 5, defaultValue: 3 }),
    ],
    events: [],
    defaultProps: { text: '标题内容', level: 3 },
    defaultStyle: { width: '100%' },
    renderer: TitleRenderer,
  },
  {
    type: 'Paragraph',
    title: '段落',
    description: '多行描述文本段落',
    category: '展示',
    icon: 'i-lucide:pilcrow',
    kind: 'leaf',
    props: [
      textareaField('text', '段落内容'),
      switchField('ellipsis', '超出省略'),
      numberField('ellipsisRows', '省略行数', { min: 1, max: 10 }),
    ],
    events: [],
    defaultProps: { text: '这是一段简洁清晰的说明文本。', ellipsis: false },
    defaultStyle: { width: '100%' },
    renderer: ParagraphRenderer,
  },
  {
    type: 'Image',
    title: '图片',
    description: '图片展示与预览',
    category: '展示',
    icon: 'i-lucide:image',
    kind: 'leaf',
    props: [
      textField('src', '图片地址'),
      textField('alt', '替代文本'),
      numberField('width', '宽度', { min: 0 }),
      numberField('height', '高度', { min: 0 }),
      switchField('preview', '允许预览'),
    ],
    events: [],
    defaultProps: {
      src: '/logo.svg',
      alt: '示例图片',
      width: 120,
      preview: true,
    },
    defaultStyle: { width: 'auto' },
    renderer: ImageRenderer,
  },
  {
    type: 'Avatar',
    title: '头像',
    description: '用户或品牌头像',
    category: '展示',
    icon: 'i-lucide:circle-user',
    kind: 'leaf',
    props: [
      textField('src', '头像地址'),
      textField('text', '文字头像'),
      selectField('shape', '形状', [
        { label: '圆形', value: 'circle' },
        { label: '方形', value: 'square' },
      ]),
      numberField('size', '尺寸', { min: 16, max: 200, defaultValue: 40 }),
    ],
    events: [],
    defaultProps: { shape: 'circle', size: 40, text: 'W' },
    defaultStyle: { width: 'auto' },
    renderer: AvatarRenderer,
  },
  {
    type: 'Tag',
    title: '标签',
    description: '状态与分类标签',
    category: '展示',
    icon: 'i-lucide:tag',
    kind: 'leaf',
    props: [
      textField('text', '标签内容'),
      selectField('color', '颜色', [
        { label: '默认', value: 'default' },
        { label: '处理中', value: 'processing' },
        { label: '成功', value: 'success' },
        { label: '警告', value: 'warning' },
        { label: '错误', value: 'error' },
      ]),
      switchField('closable', '可关闭'),
    ],
    events: [{ name: 'close', label: '关闭' }],
    defaultProps: { text: '标签', color: 'processing', closable: false },
    defaultStyle: { width: 'auto' },
    renderer: TagRenderer,
  },
  {
    type: 'Badge',
    title: '徽标',
    description: '状态点与数量徽标',
    category: '展示',
    icon: 'i-lucide:badge',
    kind: 'leaf',
    props: [
      textField('text', '展示文本'),
      numberField('count', '数量', { min: 0 }),
      selectField('status', '状态点', [
        { label: '无', value: '' },
        { label: '成功', value: 'success' },
        { label: '处理中', value: 'processing' },
        { label: '默认', value: 'default' },
        { label: '错误', value: 'error' },
        { label: '警告', value: 'warning' },
      ]),
      colorField('color', '颜色'),
    ],
    events: [],
    defaultProps: { text: '运行正常', status: 'success' },
    defaultStyle: { width: 'auto' },
    renderer: BadgeRenderer,
  },
  {
    type: 'Alert',
    title: '提示条',
    description: '信息、成功、警告与错误横幅提示',
    category: '展示',
    icon: 'i-lucide:message-square-warning',
    kind: 'leaf',
    props: [
      textField('message', '提示内容'),
      textField('description', '详细描述'),
      selectField('type', '类型', [
        { label: '信息', value: 'info' },
        { label: '成功', value: 'success' },
        { label: '警告', value: 'warning' },
        { label: '错误', value: 'error' },
      ]),
      switchField('showIcon', '显示图标'),
      switchField('banner', '横幅样式'),
      switchField('closable', '可关闭'),
    ],
    events: [{ name: 'close', label: '关闭' }],
    defaultProps: {
      message: '提示信息',
      description: '',
      type: 'info',
      showIcon: true,
      banner: false,
      closable: false,
    },
    defaultStyle: { width: '100%' },
    renderer: AlertRenderer,
  },
  {
    type: 'Progress',
    title: '进度条',
    description: '进度与任务完成度',
    category: '展示',
    icon: 'i-lucide:loader-circle',
    kind: 'leaf',
    props: [
      numberField('percent', '进度百分比', {
        min: 0,
        max: 100,
        defaultValue: 68,
      }),
      selectField('type', '类型', [
        { label: '线形', value: 'line' },
        { label: '圆形', value: 'circle' },
        { label: '仪表盘', value: 'dashboard' },
      ]),
      selectField('status', '状态', [
        { label: '默认', value: 'normal' },
        { label: '进行中', value: 'active' },
        { label: '成功', value: 'success' },
        { label: '异常', value: 'exception' },
      ]),
      colorField('strokeColor', '进度颜色'),
      numberField('strokeWidth', '线宽', { min: 1, max: 30 }),
    ],
    events: [],
    defaultProps: { percent: 68, type: 'line', status: 'normal' },
    defaultStyle: { width: '100%' },
    renderer: ProgressRenderer,
  },
  {
    type: 'Statistic',
    title: '统计数值',
    description: '核心 KPI 指标卡数值展示',
    category: '展示',
    icon: 'i-lucide:sigma',
    kind: 'leaf',
    props: [
      textField('title', '标题'),
      textField('value', '数值'),
      numberField('precision', '小数位', { min: 0, max: 6 }),
      textField('prefix', '前缀'),
      textField('suffix', '后缀'),
    ],
    events: [],
    defaultProps: { title: '总用户数', value: '12,800', precision: 0 },
    defaultStyle: { width: '100%' },
    renderer: StatisticRenderer,
  },
  {
    type: 'Divider',
    title: '分割线',
    description: '水平或垂直内容分割线',
    category: '展示',
    icon: 'i-lucide:minus',
    kind: 'leaf',
    props: [
      selectField('orientation', '方向', [
        { label: '水平', value: 'horizontal' },
        { label: '垂直', value: 'vertical' },
      ]),
      selectField('titlePlacement', '文字位置', [
        { label: '左', value: 'left' },
        { label: '中', value: 'center' },
        { label: '右', value: 'right' },
      ]),
      textField('text', '分割文案'),
      switchField('dashed', '虚线'),
    ],
    events: [],
    defaultProps: {
      orientation: 'horizontal',
      titlePlacement: 'center',
      dashed: false,
    },
    defaultStyle: { width: '100%' },
    renderer: DividerRenderer,
  },
  {
    type: 'Empty',
    title: '空状态',
    description: '无数据占位展示',
    category: '展示',
    icon: 'i-lucide:package-open',
    kind: 'leaf',
    props: [textField('description', '描述文案')],
    events: [],
    defaultProps: { description: '暂无数据' },
    defaultStyle: { width: '100%', padding: '24px' },
    renderer: EmptyRenderer,
  },
  {
    type: 'Table',
    title: '数据表格',
    description: '结构化列表数据展示，支持列配置与动态数据源绑定',
    category: '数据展示',
    icon: 'i-lucide:table',
    kind: 'leaf',
    props: [
      columnsField(),
      jsonField('dataSource', '数据源', {
        description: '静态 JSON 数组，或点击 fx 绑定 queries.<id>.data',
      }),
      textField('rowKey', '行键', { defaultValue: 'id' }),
      selectField('size', '尺寸', [
        { label: '默认', value: 'large' },
        { label: '中等', value: 'middle' },
        { label: '紧凑', value: 'small' },
      ]),
      switchField('bordered', '显示边框'),
      switchField('loading', '加载中'),
      switchField('pagination', '显示分页'),
    ],
    events: [{ name: 'change', label: '分页/排序变化' }],
    defaultProps: {
      columns: [
        { title: '名称', dataIndex: 'name', key: 'name' },
        { title: '负责人', dataIndex: 'owner', key: 'owner' },
        { title: '状态', dataIndex: 'status', key: 'status' },
      ],
      dataSource: [
        { id: '1', name: '示例数据一', owner: '张三', status: '进行中' },
        { id: '2', name: '示例数据二', owner: '李四', status: '已完成' },
      ],
      rowKey: 'id',
      bordered: false,
      loading: false,
      pagination: false,
    },
    defaultStyle: { width: '100%' },
    renderer: TableRenderer,
  },
]
