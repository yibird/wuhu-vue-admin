/**
 * Wuhu Low-Code 远程物料示例（Global Bridge 格式）
 * 使用 window.__WUHU_LOW_CODE__.vue 提供的 Vue API，避免重复打包 Vue 运行时。
 */
;(function () {
  const bridge = window.__WUHU_LOW_CODE__
  if (!bridge || !bridge.vue || !bridge.register) {
    console.error('[WeatherCard] 未检测到 __WUHU_LOW_CODE__ 运行时桥')
    return
  }

  const { defineComponent, h, computed } = bridge.vue

  const CONDITION_MAP = {
    sunny: {
      label: '晴朗',
      icon: '☀',
      accent: '#f59e0b',
      bg: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)',
    },
    cloudy: {
      label: '多云',
      icon: '⛅',
      accent: '#3b82f6',
      bg: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
    },
    rainy: {
      label: '小雨',
      icon: '🌧',
      accent: '#06b6d4',
      bg: 'linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)',
    },
    snowy: {
      label: '降雪',
      icon: '❄',
      accent: '#6366f1',
      bg: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
    },
  }

  const WeatherCard = defineComponent({
    name: 'LcRemoteWeatherCard',
    props: {
      city: { type: String, default: '上海' },
      temperature: { type: [Number, String], default: 24 },
      condition: { type: String, default: 'sunny' },
      humidity: { type: [Number, String], default: 58 },
      wind: { type: String, default: '东南风 3 级' },
    },
    emits: ['refresh'],
    setup(props, { emit }) {
      const meta = computed(
        () => CONDITION_MAP[props.condition] || CONDITION_MAP.sunny
      )

      return () =>
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              padding: '18px 20px',
              borderRadius: '12px',
              background: meta.value.bg,
              border: '1px solid rgba(15, 23, 42, 0.08)',
              color: '#0f172a',
              fontFamily: 'inherit',
            },
          },
          [
            h(
              'div',
              {
                style: { display: 'flex', flexDirection: 'column', gap: '4px' },
              },
              [
                h(
                  'div',
                  {
                    style: {
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#475569',
                    },
                  },
                  `${props.city} · ${meta.value.label}`
                ),
                h(
                  'div',
                  {
                    style: {
                      fontSize: '34px',
                      fontWeight: 700,
                      lineHeight: '1.1',
                      color: '#0f172a',
                      letterSpacing: '-0.02em',
                    },
                  },
                  `${props.temperature}°C`
                ),
                h(
                  'div',
                  {
                    style: {
                      fontSize: '12px',
                      color: '#64748b',
                      marginTop: '4px',
                    },
                  },
                  `湿度 ${props.humidity}% · ${props.wind}`
                ),
              ]
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: '10px',
                },
              },
              [
                h(
                  'span',
                  { style: { fontSize: '36px', lineHeight: 1 } },
                  meta.value.icon
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: () => emit('refresh', { city: props.city }),
                    style: {
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#ffffff',
                      background: meta.value.accent,
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                    },
                  },
                  '更新天气'
                ),
              ]
            ),
          ]
        )
    },
  })

  bridge.register('WeatherCard', WeatherCard)
})()
