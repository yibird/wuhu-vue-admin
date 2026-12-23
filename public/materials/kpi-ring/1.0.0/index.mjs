/**
 * Wuhu Low-Code 远程物料示例（标准 ESM 格式）
 * 直接通过浏览器原生 ES Module import() 加载，零构建依赖。
 */
const bridge = window.__WUHU_LOW_CODE__
if (!bridge || !bridge.vue) {
  throw new Error('[KpiRing] 缺少 __WUHU_LOW_CODE__ Vue 运行时桥')
}

const { defineComponent, h, computed } = bridge.vue

export default defineComponent({
  name: 'LcRemoteKpiRing',
  props: {
    title: { type: String, default: '季度目标达成率' },
    subtitle: { type: String, default: '较上月提升 +6.4%' },
    percent: { type: Number, default: 78 },
    color: { type: String, default: '#1677ff' },
    unit: { type: String, default: '%' },
  },
  setup(props) {
    const clamped = computed(() =>
      Math.max(0, Math.min(100, Number(props.percent) || 0))
    )
    const radius = 32
    const circumference = 2 * Math.PI * radius
    const dashOffset = computed(() => circumference * (1 - clamped.value / 100))

    return () =>
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            padding: '16px 18px',
            borderRadius: '10px',
            background: 'rgb(var(--w-bg-container, 255 255 255))',
            border: '1px solid rgb(var(--w-border-regular, 224 228 234))',
          },
        },
        [
          h(
            'svg',
            {
              width: 80,
              height: 80,
              viewBox: '0 0 80 80',
              style: { flexShrink: 0, transform: 'rotate(-90deg)' },
            },
            [
              h('circle', {
                cx: 40,
                cy: 40,
                r: radius,
                fill: 'none',
                stroke: 'rgb(var(--w-border-secondary, 234 237 242))',
                'stroke-width': 7,
              }),
              h('circle', {
                cx: 40,
                cy: 40,
                r: radius,
                fill: 'none',
                stroke: props.color,
                'stroke-width': 7,
                'stroke-linecap': 'round',
                'stroke-dasharray': circumference,
                'stroke-dashoffset': dashOffset.value,
                style: { transition: 'stroke-dashoffset 0.35s ease' },
              }),
            ]
          ),
          h('div', { style: { minWidth: 0, flex: 1 } }, [
            h(
              'div',
              {
                style: {
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'rgb(var(--w-text-main, 17 24 39))',
                },
              },
              props.title
            ),
            h(
              'div',
              {
                style: {
                  fontSize: '26px',
                  fontWeight: 700,
                  lineHeight: 1.25,
                  marginTop: '2px',
                  color: props.color,
                },
              },
              `${clamped.value}${props.unit}`
            ),
            h(
              'div',
              {
                style: {
                  fontSize: '12px',
                  marginTop: '4px',
                  color: 'rgb(var(--w-text-secondary, 107 114 128))',
                },
              },
              props.subtitle
            ),
          ]),
        ]
      )
  },
})
