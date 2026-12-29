import { computed, inject, provide, watch } from 'vue'
import { isNullish } from '@/utils/is'
import type { ComputedRef, Ref } from 'vue'

import {
  componentRegistry,
  registryVersion,
  FORM_CONTEXT_KEY,
  NODE_CONTEXT_KEY,
  RUNTIME_KEY,
  getLayout,
  mergeStyle,
  resolveNodeClassName,
  resolveNodeStyle,
} from '../core'
import type {
  MaterialStatus,
  ComponentSchema,
  FlatNodeRecord,
  LayoutMode,
} from '../core'

function handlerKey(name: string) {
  return `on${name.charAt(0).toUpperCase()}${name.slice(1)}`
}

/**
 * 节点渲染绑定：
 * 设计器画布与运行时共用同一套属性解析、表达式求值、样式计算与远程物料懒加载。
 */
export function useNodeBinding(
  nodeSource: Ref<ComponentSchema | FlatNodeRecord | undefined>,
  options: {
    parentLayout: Ref<LayoutMode>
    parentDirection?: Ref<'row' | 'column' | undefined>
    parentColumns?: Ref<number | undefined>
    mode: 'design' | 'runtime'
  }
) {
  const runtime = inject(RUNTIME_KEY)
  if (!runtime) {
    throw new Error(
      '[low-code] Runtime 未注入，请在 RuntimeProvider 内渲染节点'
    )
  }
  const form = inject(FORM_CONTEXT_KEY, undefined)

  provide(NODE_CONTEXT_KEY, {
    nodeId: computed(() => nodeSource.value?.id ?? ''),
    mode: options.mode,
  })

  const registered = computed(() => {
    registryVersion.value
    const type = nodeSource.value?.type
    return type ? componentRegistry.get(type) : undefined
  })

  const definition = computed(() => registered.value?.definition)

  const materialStatus: ComputedRef<MaterialStatus | 'missing'> = computed(
    () => {
      const item = registered.value
      if (!item) return 'missing'
      return item.state.value.status
    }
  )

  const materialError = computed(() => registered.value?.state.value.error)

  const component = computed(() => {
    registryVersion.value
    const item = registered.value
    if (!item) return undefined
    // 依赖 state.value 确保异步加载完成后立即刷新组件引用
    if (item.state.value.status === 'ready') return item.component
    return item.component
  })

  // 远程物料首次挂载时自动触发 single-flight 懒加载（重复挂载不会重复请求）
  watch(
    () => [
      registered.value?.definition.type,
      registered.value?.state.value.status,
    ],
    () => {
      const item = registered.value
      if (
        item &&
        !item.component &&
        item.bundle &&
        item.state.value.status === 'idle'
      ) {
        componentRegistry.resolveComponent(item.definition.type).catch(() => {})
      }
    },
    { immediate: true }
  )

  function retryLoad() {
    const type = nodeSource.value?.type
    if (!type) return
    componentRegistry
      .resolveComponent(type, { forceReload: true })
      .catch(() => {})
  }

  const resolvedProps = computed(() => {
    const node = nodeSource.value
    if (!node) return {}
    const props = runtime.resolveProps(node)
    const model = definition.value?.model
    if (form && model) {
      const name = props.name
      if (!isNullish(name) && name !== '') {
        const modelValue = form.model.value?.[String(name)]
        if (modelValue !== undefined) {
          props[model.prop] = modelValue
        }
      }
    }
    return props
  })

  const listeners = computed(() => {
    // 设计态不派发业务事件，避免选中组件时误触提交/跳转等行为
    if (options.mode === 'design') return {}
    const node = nodeSource.value
    if (!node) return {}

    const result: Record<string, (payload?: unknown) => void> = {}
    for (const event of definition.value?.events ?? []) {
      result[handlerKey(event.name)] = (payload?: unknown) => {
        runtime.dispatch(node, event.name, payload)
      }
    }
    const model = definition.value?.model
    if (form && model) {
      const existing = result[model.event]
      result[model.event] = (payload?: unknown) => {
        const name = resolvedProps.value.name
        if (!isNullish(name) && name !== '') {
          form.model.value[String(name)] = payload
        }
        existing?.(payload)
      }
    }
    return result
  })

  const mergedStyle = computed(() =>
    mergeStyle(nodeSource.value?.style, runtime.device.value)
  )

  const layout = computed<LayoutMode>(() => getLayout(mergedStyle.value))

  const direction = computed<'row' | 'column' | undefined>(() =>
    layout.value === 'flex'
      ? (mergedStyle.value.direction ?? 'column')
      : undefined
  )

  const columns = computed<number | undefined>(() =>
    layout.value === 'grid'
      ? Math.max(1, mergedStyle.value.columns ?? 2)
      : undefined
  )

  const style = computed(() => {
    const node = nodeSource.value
    if (!node) return {}
    return resolveNodeStyle(node, {
      device: runtime.device.value,
      parentLayout: options.parentLayout.value,
      parentDirection: options.parentDirection?.value,
      parentColumns: options.parentColumns?.value,
      isContainer: Boolean(definition.value?.acceptsChildren),
    })
  })

  const customClassName = computed(() => {
    const node = nodeSource.value
    if (!node) return undefined
    return resolveNodeClassName(node, runtime.device.value)
  })

  const acceptsChildren = computed(() =>
    Boolean(definition.value?.acceptsChildren)
  )
  const slotName = computed(() => definition.value?.slot ?? 'default')

  const visible = computed(() => {
    if (options.mode === 'design') return true
    const id = nodeSource.value?.id
    if (id && runtime.nodeOverrides[id]?.visible !== undefined) {
      return Boolean(runtime.nodeOverrides[id].visible)
    }
    const expr = nodeSource.value?.condition?.visible
    if (!expr) return true
    return Boolean(runtime.evaluate(expr, { fallback: true }))
  })

  const conditionHidden = computed(() => {
    const expr = nodeSource.value?.condition?.visible
    if (!expr) return false
    return !runtime.evaluate(expr, { fallback: true })
  })

  const disabled = computed(() => {
    const id = nodeSource.value?.id
    if (
      options.mode === 'runtime' &&
      id &&
      runtime.nodeOverrides[id]?.disabled !== undefined
    ) {
      return Boolean(runtime.nodeOverrides[id].disabled)
    }
    const expr = nodeSource.value?.condition?.disabled
    if (!expr) return false
    return Boolean(runtime.evaluate(expr, { fallback: false }))
  })

  return {
    runtime,
    definition,
    component,
    materialStatus,
    materialError,
    retryLoad,
    resolvedProps,
    listeners,
    style,
    customClassName,
    layout,
    direction,
    columns,
    acceptsChildren,
    slotName,
    visible,
    conditionHidden,
    disabled,
  }
}
