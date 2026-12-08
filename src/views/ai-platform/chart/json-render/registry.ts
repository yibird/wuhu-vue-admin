import { defineComponent, h, ref, watch } from 'vue'
import { Segmented } from 'antdv-next'
import { useStateStore } from '@json-render/vue'
import type { PropType, VNode } from 'vue'
import type { UIElement } from '@json-render/core'
import type {
  BaseComponentProps,
  ComponentRegistry,
  EventHandle,
} from '@json-render/vue'
import ChartBlock from '../components/main/chart-block.vue'
import type { CatalogComponentName, CatalogComponentProps } from './catalog'

const BORDER = 'b-1-muted'
const SURFACE = 'rounded-12 bg-container'

type ComponentRendererMap = {
  [K in CatalogComponentName]: (
    ctx: BaseComponentProps<CatalogComponentProps<K>>
  ) => VNode | VNode[] | null | string
}

function formatStatValue(
  value: string | number,
  formatter?: 'number' | 'currency' | 'percent'
): string {
  if (typeof value === 'string') return value
  if (!Number.isFinite(value)) return String(value)

  if (formatter === 'currency') {
    return `¥${value.toLocaleString('zh-CN')}`
  }
  if (formatter === 'percent') {
    return `${value}%`
  }
  return value.toLocaleString('zh-CN')
}

function getTrendClass(trend: string): string {
  const trimmed = trend.trim()
  if (trimmed.startsWith('+') || trimmed.startsWith('↑')) {
    return 'bg-success/12 text-success'
  }
  if (trimmed.startsWith('-') || trimmed.startsWith('↓')) {
    return 'bg-error/12 text-error'
  }
  return 'bg-muted text-secondary'
}

const TONE_BADGE_MAP: Record<string, string> = {
  default: 'bg-muted text-secondary',
  primary: 'bg-primary/12 text-primary',
  success: 'bg-success/12 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-error/12 text-error',
}

const ALERT_TONE_MAP: Record<
  string,
  { wrapper: string; dot: string; title: string }
> = {
  info: {
    wrapper: 'bg-primary/7 border-primary/20',
    dot: 'bg-primary',
    title: 'text-primary',
  },
  success: {
    wrapper: 'bg-success/8 border-success/22',
    dot: 'bg-success',
    title: 'text-success',
  },
  warning: {
    wrapper: 'bg-warning/10 border-warning/25',
    dot: 'bg-warning',
    title: 'text-warning',
  },
  danger: {
    wrapper: 'bg-error/8 border-error/22',
    dot: 'bg-error',
    title: 'text-error',
  },
}

const PROGRESS_TONE_MAP: Record<string, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-error',
}

const PRIORITY_META: Record<string, { label: string; cls: string }> = {
  high: { label: 'P0 高', cls: 'bg-error/12 text-error' },
  medium: { label: 'P1 中', cls: 'bg-warning/15 text-warning' },
  low: { label: 'P2 低', cls: 'bg-muted text-secondary' },
}

const InteractiveChecklist = defineComponent({
  name: 'JsonRenderInteractiveChecklist',
  props: {
    title: { type: String, default: undefined },
    items: {
      type: Array as PropType<CatalogComponentProps<'Checklist'>['items']>,
      required: true,
    },
  },
  setup(props) {
    const checkedState = ref<boolean[]>(
      props.items.map((item) => Boolean(item.checked))
    )

    watch(
      () => props.items,
      (next) => {
        checkedState.value = next.map(
          (item, index) => checkedState.value[index] ?? Boolean(item.checked)
        )
      }
    )

    const toggle = (index: number) => {
      const next = [...checkedState.value]
      next[index] = !next[index]
      checkedState.value = next
    }

    return () => {
      const total = props.items.length
      const completed = checkedState.value.filter(Boolean).length
      const percent = total ? Math.round((completed / total) * 100) : 0

      return h(
        'div',
        { class: `${SURFACE} ${BORDER} p-12 flex flex-col gap-8` },
        [
          h('div', { class: 'flex items-center justify-between gap-8' }, [
            h(
              'span',
              { class: 'text-13px text-main font-600' },
              props.title || '执行清单'
            ),
            h(
              'span',
              {
                class:
                  'rounded-full bg-primary/10 px-8 py-2 text-11px text-primary font-500 tabular-nums',
              },
              `${completed} / ${total} 已完成 (${percent}%)`
            ),
          ]),
          h(
            'div',
            { class: 'h-4 w-full overflow-hidden rounded-full bg-muted' },
            [
              h('div', {
                class:
                  'h-full rounded-full bg-primary transition-[width] duration-250 ease-out',
                style: { width: `${percent}%` },
              }),
            ]
          ),
          h(
            'div',
            { class: 'flex flex-col gap-4' },
            props.items.map((item, index) => {
              const isChecked = Boolean(checkedState.value[index])
              const priority = item.priority
                ? PRIORITY_META[item.priority]
                : undefined

              return h(
                'button',
                {
                  key: item.id ?? `${item.title}-${index}`,
                  type: 'button',
                  class: [
                    'w-full flex items-start gap-10 rounded-9 border-0 px-10 py-8 text-left cursor-pointer transition-colors',
                    isChecked
                      ? 'bg-muted/45 text-muted'
                      : 'bg-secondary/50 text-main hover:bg-hover',
                  ],
                  onClick: () => toggle(index),
                },
                [
                  h(
                    'span',
                    {
                      class: [
                        'mt-2 size-16 shrink-0 inline-flex items-center justify-center rounded-5 border-1 border-solid transition-colors',
                        isChecked
                          ? 'border-primary bg-primary text-white'
                          : 'border-secondary bg-container text-transparent',
                      ],
                    },
                    '✓'
                  ),
                  h('span', { class: 'min-w-0 flex-1 flex flex-col gap-2' }, [
                    h(
                      'span',
                      {
                        class: [
                          'text-13px leading-20px font-500 transition-colors',
                          isChecked ? 'line-through text-muted' : 'text-main',
                        ],
                      },
                      item.title
                    ),
                    item.meta
                      ? h(
                          'span',
                          { class: 'text-11px text-secondary leading-16px' },
                          item.meta
                        )
                      : undefined,
                  ]),
                  priority
                    ? h(
                        'span',
                        {
                          class: `shrink-0 rounded-5 px-6 py-2 text-10px font-600 ${priority.cls}`,
                        },
                        priority.label
                      )
                    : undefined,
                ]
              )
            })
          ),
        ]
      )
    }
  },
})

const InteractiveTabs = defineComponent({
  name: 'JsonRenderInteractiveTabs',
  props: {
    options: {
      type: Array as PropType<CatalogComponentProps<'Tabs'>['options']>,
      required: true,
    },
    value: { type: String, default: undefined },
    bindingPath: { type: String, default: undefined },
    onSelect: { type: Function as PropType<() => void>, default: undefined },
  },
  setup(props) {
    const { set: setStateValue } = useStateStore()
    const localValue = ref(props.value ?? props.options[0]?.value ?? '')

    watch(
      () => props.value,
      (next) => {
        if (next !== undefined) localValue.value = next
      }
    )

    return () => {
      const current =
        props.bindingPath !== undefined
          ? (props.value ?? props.options[0]?.value ?? '')
          : localValue.value

      return h('div', { class: 'inline-flex' }, [
        h(Segmented, {
          value: current,
          options: props.options.map((opt) => ({
            label: opt.label,
            value: opt.value,
          })),
          onChange: (nextVal: string | number) => {
            const next = String(nextVal)
            localValue.value = next
            if (props.bindingPath) setStateValue(props.bindingPath, next)
            props.onSelect?.()
          },
        }),
      ])
    }
  },
})

function buildRegistry(components: ComponentRendererMap): ComponentRegistry {
  const result: ComponentRegistry = {}

  for (const [name, renderFn] of Object.entries(components)) {
    const renderComponent = renderFn as (
      ctx: BaseComponentProps<Record<string, unknown>>
    ) => VNode | VNode[] | null | string

    result[name] = defineComponent({
      name: `JsonRenderRegistry_${name}`,
      props: {
        element: {
          type: Object as PropType<UIElement>,
          required: true,
        },
        emit: {
          type: Function as PropType<(event: string) => void>,
          required: true,
        },
        on: {
          type: Function as PropType<(event: string) => EventHandle>,
          required: true,
        },
        bindings: {
          type: Object as PropType<Record<string, string>>,
          default: undefined,
        },
        loading: {
          type: Boolean,
          default: undefined,
        },
      },
      setup(registryProps, { slots }) {
        return () =>
          renderComponent({
            props: registryProps.element.props,
            children: slots.default?.(),
            slots,
            emit: registryProps.emit,
            on: registryProps.on,
            bindings: registryProps.bindings,
            loading: registryProps.loading,
          })
      },
    })
  }

  return result
}

/**
 * 组件渲染注册表。
 * 动作处理逻辑由 GeneratedView 通过 JSONUIProvider 的 handlers 注入。
 */
export const registry: ComponentRegistry = buildRegistry({
  Card: ({ props, children }) =>
    h('section', { class: `${SURFACE} ${BORDER} p-16 flex flex-col gap-12` }, [
      props.title || props.subtitle || props.badge
        ? h('header', { class: 'flex items-start justify-between gap-10' }, [
            h('div', { class: 'min-w-0' }, [
              props.title
                ? h(
                    'div',
                    { class: 'text-14px text-main font-600 leading-20px' },
                    props.title
                  )
                : undefined,
              props.subtitle
                ? h(
                    'div',
                    { class: 'mt-3 text-12px text-secondary leading-18px' },
                    props.subtitle
                  )
                : undefined,
            ]),
            props.badge
              ? h(
                  'span',
                  {
                    class:
                      'shrink-0 rounded-full bg-primary/10 px-8 py-2 text-11px text-primary font-500',
                  },
                  props.badge
                )
              : undefined,
          ])
        : undefined,
      h('div', { class: 'flex flex-col gap-12 min-w-0' }, children),
    ]),

  Grid: ({ props, children }) => {
    const cols = props.columns ?? 2
    const responsiveClass =
      cols >= 4
        ? 'grid-cols-4 max-lg:grid-cols-2 max-sm:grid-cols-1'
        : cols === 3
          ? 'grid-cols-3 max-md:grid-cols-1'
          : cols === 2
            ? 'grid-cols-2 max-md:grid-cols-1'
            : 'grid-cols-1'

    return h(
      'div',
      {
        class: `grid ${responsiveClass}`,
        style: {
          gap: `${props.gap ?? 12}px`,
        },
      },
      children
    )
  },

  Stack: ({ props, children }) => {
    const alignMap: Record<string, string> = {
      start: 'items-start',
      center: 'items-center',
      end: 'items-end',
      stretch: 'items-stretch',
    }
    return h(
      'div',
      {
        class: [
          'flex min-w-0',
          props.direction === 'row' ? 'flex-row' : 'flex-col',
          props.wrap ? 'flex-wrap' : '',
          props.align ? (alignMap[props.align] ?? '') : '',
        ],
        style: {
          gap: `${props.gap ?? 10}px`,
        },
      },
      children
    )
  },

  Heading: ({ props }) => {
    const level = props.level ?? 2
    const sizes: Record<number, string> = {
      1: 'text-18px font-700',
      2: 'text-16px font-600',
      3: 'text-14px font-600',
      4: 'text-13px font-600',
    }

    return h(
      `h${level}`,
      { class: `m-0 text-main leading-snug ${sizes[level] ?? sizes[4]}` },
      props.text
    )
  },

  Text: ({ props }) => {
    const toneClass =
      props.tone === 'muted'
        ? 'text-secondary text-12px leading-20px'
        : props.tone === 'accent'
          ? 'text-primary text-13px font-500 leading-22px'
          : 'text-regular text-13px leading-22px'
    return h('p', { class: `m-0 ${toneClass}` }, props.content)
  },

  Stat: ({ props }) =>
    h(
      'div',
      {
        class:
          'rounded-11 b-1-muted bg-[rgb(var(--w-bg-secondary)/55%)] px-13 py-11 transition-colors hover:border-primary/30',
      },
      [
        h(
          'div',
          { class: 'text-12px text-secondary leading-18px' },
          props.label
        ),
        h(
          'div',
          {
            class: 'mt-6 flex items-baseline justify-between gap-8 flex-wrap',
          },
          [
            h(
              'span',
              {
                class:
                  'text-20px text-main font-700 leading-26px tabular-nums tracking-tight',
              },
              formatStatValue(props.value, props.formatter)
            ),
            props.trend
              ? h(
                  'span',
                  {
                    class: `rounded-full px-6 py-1 text-11px font-600 tabular-nums ${getTrendClass(props.trend)}`,
                  },
                  props.trend
                )
              : undefined,
          ]
        ),
      ]
    ),

  Table: ({ props }) =>
    h('div', { class: `${SURFACE} ${BORDER} overflow-x-auto` }, [
      h('table', { class: 'w-full border-collapse text-13px' }, [
        h(
          'thead',
          null,
          h(
            'tr',
            {
              class: 'border-0 b-b-1-muted bg-[rgb(var(--w-bg-secondary)/60%)]',
            },
            props.columns.map((column) =>
              h(
                'th',
                {
                  key: column,
                  class:
                    'px-12 py-9 text-left text-12px text-secondary font-600 whitespace-nowrap',
                },
                column
              )
            )
          )
        ),
        h(
          'tbody',
          null,
          props.rows.map((row, rowIndex) =>
            h(
              'tr',
              {
                key: rowIndex,
                class:
                  'border-0 b-b-1-muted last:border-b-0 transition-colors hover:bg-hover/60',
              },
              row.map((cell, cellIndex) =>
                h(
                  'td',
                  {
                    key: cellIndex,
                    class: [
                      'px-12 py-9 text-main whitespace-nowrap',
                      typeof cell === 'number' ? 'tabular-nums font-500' : '',
                    ],
                  },
                  String(cell)
                )
              )
            )
          )
        ),
      ]),
    ]),

  Chart: ({ props }) =>
    h(
      'div',
      {
        class:
          'rounded-11 b-1-muted bg-[rgb(var(--w-bg-secondary)/35%)] p-12 min-w-0',
      },
      [
        h(ChartBlock, {
          type: props.type,
          rows: props.rows,
          title: props.title,
          height: props.height,
          switchable: props.switchable ?? true,
        }),
      ]
    ),

  Button: ({ props, emit }) => {
    const variantClass =
      props.variant === 'primary'
        ? 'border-0 bg-primary text-white hover:opacity-90'
        : props.variant === 'ghost'
          ? 'border-0 bg-transparent text-secondary hover:(bg-hover text-main)'
          : 'b-1-secondary bg-container text-main hover:(border-primary/45 bg-hover text-primary)'

    return h(
      'button',
      {
        type: 'button',
        class: `h-32 inline-flex items-center justify-center gap-5 rounded-8 px-12 text-12px font-500 cursor-pointer transition-colors ${variantClass}`,
        onClick: () => emit('press'),
      },
      props.label
    )
  },

  Badge: ({ props }) =>
    h(
      'span',
      {
        class: `inline-flex items-center rounded-full px-8 py-2 text-11px font-500 ${TONE_BADGE_MAP[props.tone ?? 'default'] ?? TONE_BADGE_MAP.default}`,
      },
      props.label
    ),

  Alert: ({ props }) => {
    const tone = ALERT_TONE_MAP[props.tone ?? 'info'] ?? ALERT_TONE_MAP.info
    return h(
      'div',
      {
        class: `flex items-start gap-9 rounded-10 border-1 border-solid px-12 py-10 ${tone.wrapper}`,
      },
      [
        h('span', {
          class: `mt-6 size-7 shrink-0 rounded-full ${tone.dot}`,
        }),
        h('div', { class: 'min-w-0 flex-1' }, [
          h(
            'div',
            { class: `text-13px font-600 leading-19px ${tone.title}` },
            props.title
          ),
          props.description
            ? h(
                'div',
                { class: 'mt-2 text-12px text-regular leading-19px' },
                props.description
              )
            : undefined,
        ]),
      ]
    )
  },

  Progress: ({ props }) => {
    const pct = Math.min(100, Math.max(0, Math.round(props.value)))
    const barClass =
      PROGRESS_TONE_MAP[props.tone ?? 'primary'] ?? PROGRESS_TONE_MAP.primary

    return h('div', { class: 'flex flex-col gap-5' }, [
      h('div', { class: 'flex items-center justify-between gap-8 text-12px' }, [
        h('span', { class: 'text-main font-500 truncate' }, props.label),
        h('span', { class: 'text-secondary tabular-nums font-600' }, `${pct}%`),
      ]),
      h('div', { class: 'h-6 w-full overflow-hidden rounded-full bg-muted' }, [
        h('div', {
          class: `h-full rounded-full transition-[width] duration-300 ease-out ${barClass}`,
          style: { width: `${pct}%` },
        }),
      ]),
      props.hint
        ? h('div', { class: 'text-11px text-muted' }, props.hint)
        : undefined,
    ])
  },

  Tabs: ({ props, bindings, emit }) =>
    h(InteractiveTabs, {
      options: props.options,
      value: props.value,
      bindingPath: bindings?.value,
      onSelect: () => emit('change'),
    }),

  Checklist: ({ props }) =>
    h(InteractiveChecklist, {
      title: props.title,
      items: props.items,
    }),
})
