import type { MaterialSchema } from '../schema/types'

/**
 * 在线代码物料默认源码模板（Inline ESM 格式）
 */
export const INLINE_MATERIAL_TEMPLATE = `const { defineComponent, h } = window.__WUHU_LOW_CODE__.vue

export default defineComponent({
  name: 'AnnouncementBanner',
  props: {
    title: { type: String, default: '系统升级公告' },
    content: { type: String, default: '本周末 02:00 - 04:00 将进行例行维护，请提前保存数据。' },
    accent: { type: String, default: '#1677ff' },
    badge: { type: String, default: 'NEW' },
  },
  emits: ['action'],
  setup(props, { emit }) {
    return () =>
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '14px 18px',
            borderRadius: '10px',
            borderLeft: '4px solid ' + props.accent,
            background: 'rgb(var(--w-bg-secondary, 248 250 252))',
            border: '1px solid rgb(var(--w-border-regular, 224 228 234))',
            borderLeftWidth: '4px',
            borderLeftColor: props.accent,
          },
        },
        [
          h('div', { style: { minWidth: 0, flex: 1 } }, [
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, [
              h(
                'span',
                {
                  style: {
                    padding: '1px 6px',
                    borderRadius: '4px',
                    fontSize: '10px',
                    fontWeight: 700,
                    color: '#fff',
                    background: props.accent,
                  },
                },
                props.badge
              ),
              h(
                'strong',
                { style: { fontSize: '14px', color: 'rgb(var(--w-text-main, 17 24 39))' } },
                props.title
              ),
            ]),
            h(
              'div',
              {
                style: {
                  marginTop: '4px',
                  fontSize: '12px',
                  color: 'rgb(var(--w-text-secondary, 107 114 128))',
                },
              },
              props.content
            ),
          ]),
          h(
            'button',
            {
              type: 'button',
              onClick: () => emit('action', { title: props.title }),
              style: {
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 500,
                color: props.accent,
                background: 'transparent',
                border: '1px solid ' + props.accent,
                borderRadius: '6px',
                cursor: 'pointer',
                flexShrink: 0,
              },
            },
            '查看详情'
          ),
        ]
      )
  },
})
`

/**
 * 物料中心内置的一键注册示例（涵盖 Global / ESM / Inline / 失败重试验证）
 */
export interface MaterialPreset {
  id: string
  badge: string
  summary: string
  material: MaterialSchema
}

export const ONLINE_MATERIAL_PRESETS: MaterialPreset[] = [
  {
    id: 'weather-card',
    badge: 'Global Bridge',
    summary:
      '远程脚本通过 window.__WUHU_LOW_CODE__.register 注册（防重复加载）',
    material: {
      id: 'material-WeatherCard',
      type: 'WeatherCard',
      name: '天气卡片',
      version: '1.0.0',
      description: '远程 Global 脚本物料，支持城市/温度/天气状态与刷新事件',
      icon: 'i-lucide:cloud-sun',
      category: '远程物料',
      definition: {
        type: 'WeatherCard',
        title: '天气卡片',
        description: '远程 Global 脚本物料，支持城市、温度与天气状态',
        category: '远程物料',
        icon: 'i-lucide:cloud-sun',
        kind: 'remote',
        version: '1.0.0',
        props: [
          { key: 'city', label: '城市', type: 'text', defaultValue: '上海' },
          {
            key: 'temperature',
            label: '温度 (°C)',
            type: 'number',
            defaultValue: 24,
          },
          {
            key: 'condition',
            label: '天气状况',
            type: 'select',
            defaultValue: 'sunny',
            options: [
              { label: '晴朗', value: 'sunny' },
              { label: '多云', value: 'cloudy' },
              { label: '小雨', value: 'rainy' },
              { label: '降雪', value: 'snowy' },
            ],
          },
          {
            key: 'humidity',
            label: '湿度 (%)',
            type: 'number',
            min: 0,
            max: 100,
            defaultValue: 58,
          },
          {
            key: 'wind',
            label: '风力风向',
            type: 'text',
            defaultValue: '东南风 3 级',
          },
        ],
        events: [{ name: 'refresh', label: '点击更新天气' }],
        defaultProps: {
          city: '上海',
          temperature: 24,
          condition: 'sunny',
          humidity: 58,
          wind: '东南风 3 级',
        },
        defaultStyle: { width: '100%' },
      },
      bundle: {
        url: '/materials/weather-card/1.0.0/index.js',
        format: 'global',
        version: '1.0.0',
      },
    },
  },
  {
    id: 'kpi-ring',
    badge: 'ESM Module',
    summary: '原生 ES Module 动态加载（SVG 环形 KPI 达成率卡片）',
    material: {
      id: 'material-KpiRing',
      type: 'KpiRing',
      name: '环形 KPI 卡片',
      version: '1.0.0',
      description: '标准 ESM 远程物料，展示目标达成率圆环',
      icon: 'i-lucide:pie-chart',
      category: '远程物料',
      definition: {
        type: 'KpiRing',
        title: '环形 KPI 卡片',
        description: '标准 ESM 远程物料，支持目标进度与主题色配置',
        category: '远程物料',
        icon: 'i-lucide:pie-chart',
        kind: 'remote',
        version: '1.0.0',
        props: [
          {
            key: 'title',
            label: '标题',
            type: 'text',
            defaultValue: '季度目标达成率',
          },
          {
            key: 'subtitle',
            label: '副标题',
            type: 'text',
            defaultValue: '较上月提升 +6.4%',
          },
          {
            key: 'percent',
            label: '百分比',
            type: 'slider',
            min: 0,
            max: 100,
            defaultValue: 78,
          },
          {
            key: 'color',
            label: '主题色',
            type: 'color',
            defaultValue: '#1677ff',
          },
          { key: 'unit', label: '单位', type: 'text', defaultValue: '%' },
        ],
        events: [],
        defaultProps: {
          title: '季度目标达成率',
          subtitle: '较上月提升 +6.4%',
          percent: 78,
          color: '#1677ff',
          unit: '%',
        },
        defaultStyle: { width: '100%' },
      },
      bundle: {
        url: '/materials/kpi-ring/1.0.0/index.mjs',
        format: 'esm',
        version: '1.0.0',
      },
    },
  },
  {
    id: 'announcement-banner',
    badge: '在线代码',
    summary: '在线编写 Vue 组件源码直接编译注册，无需独立静态服务器',
    material: {
      id: 'material-AnnouncementBanner',
      type: 'AnnouncementBanner',
      name: '公告横幅',
      version: '1.0.0',
      description: '在线代码编译注册的自定义公告横幅物料',
      icon: 'i-lucide:megaphone',
      category: '远程物料',
      definition: {
        type: 'AnnouncementBanner',
        title: '公告横幅',
        description: '在线代码物料，支持自定义强调色、徽章与点击动作',
        category: '远程物料',
        icon: 'i-lucide:megaphone',
        kind: 'remote',
        version: '1.0.0',
        props: [
          {
            key: 'title',
            label: '公告标题',
            type: 'text',
            defaultValue: '系统升级公告',
          },
          {
            key: 'content',
            label: '公告内容',
            type: 'textarea',
            defaultValue:
              '本周末 02:00 - 04:00 将进行例行维护，请提前保存数据。',
          },
          { key: 'badge', label: '角标', type: 'text', defaultValue: 'NEW' },
          {
            key: 'accent',
            label: '强调色',
            type: 'color',
            defaultValue: '#1677ff',
          },
        ],
        events: [{ name: 'action', label: '点击查看详情' }],
        defaultProps: {
          title: '系统升级公告',
          content: '本周末 02:00 - 04:00 将进行例行维护，请提前保存数据。',
          badge: 'NEW',
          accent: '#1677ff',
        },
        defaultStyle: { width: '100%' },
      },
      bundle: {
        url: 'inline://AnnouncementBanner',
        format: 'inline',
        version: '1.0.0',
        code: INLINE_MATERIAL_TEMPLATE,
      },
    },
  },
]
