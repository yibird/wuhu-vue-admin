import {
  computed,
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  onMounted,
  provide,
  watch,
} from 'vue'
import type { Component, ComputedRef, Ref } from 'vue'

import { FORM_CONTEXT_KEY, NODE_CONTEXT_KEY, RUNTIME_KEY } from '../core'
import type {
  ComponentMethodHandler,
  RuntimeApi,
  ComponentDefinition,
  PropField,
  StyleSchema,
} from '../core'

/**
 * Widget 运行时桥接上下文（隔离底层 InjectionKey，解耦具体 Widget 与内核实现）
 */
export interface WidgetRuntimeBridge {
  /**
   * 当前是否处于设计器画布编辑态
   */
  isDesignMode: ComputedRef<boolean>
  /**
   * 当前节点唯一 ID
   */
  nodeId: ComputedRef<string>
  /**
   * 运行时引擎实例（仅必要场景如刷新自动查询时读取）
   */
  runtime: RuntimeApi | undefined
}

/**
 * 获取当前 Widget 的运行态/设计态上下文
 */
export function useWidgetContext(): WidgetRuntimeBridge {
  const runtime = inject(RUNTIME_KEY, undefined)
  const nodeCtx = inject(NODE_CONTEXT_KEY, undefined)

  return {
    isDesignMode: computed(() => nodeCtx?.mode === 'design'),
    nodeId: computed(() => nodeCtx?.nodeId.value ?? ''),
    runtime,
  }
}

/**
 * 在运行态自动向引擎注册当前 Widget 实例的可调用方法，卸载或节点 ID 变更时自动清理
 */
export function useExposeWidgetMethods(
  methods: Record<string, ComponentMethodHandler>
) {
  const runtime = inject(RUNTIME_KEY, undefined)
  const nodeCtx = inject(NODE_CONTEXT_KEY, undefined)
  let registeredId = ''

  function unregister() {
    if (runtime && registeredId) {
      runtime.unregisterComponent(registeredId)
      registeredId = ''
    }
  }

  function register() {
    unregister()
    const id = nodeCtx?.nodeId.value ?? ''
    if (runtime && nodeCtx?.mode === 'runtime' && id) {
      runtime.registerComponent(id, methods)
      registeredId = id
    }
  }

  onMounted(register)

  if (nodeCtx) {
    watch(
      () => nodeCtx.nodeId.value,
      () => register()
    )
  }

  onBeforeUnmount(unregister)
}

/**
 * Form / SearchForm 类容器向下游表单控件注入自动双向绑定模型
 */
export function provideWidgetFormModel(model: Ref<Record<string, unknown>>) {
  provide(FORM_CONTEXT_KEY, { model })
}

/**
 * 类型安全的 Widget 定义辅助函数
 */
export function defineWidget(
  definition: ComponentDefinition
): ComponentDefinition {
  return definition
}

/**
 * 为无需额外模板包装的原生组件库叶节点创建透传适配器
 */
export function createNativeWidget(
  name: string,
  component: Component
): Component {
  return defineComponent({
    name,
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => h(component, attrs, slots)
    },
  })
}

// ---------------- 属性面板字段 Schema 构建工厂 ----------------

type FieldExtras = Partial<Omit<PropField, 'key' | 'label' | 'type'>>

export const textField = (
  key: string,
  label: string,
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'text', ...extras })

export const textareaField = (
  key: string,
  label: string,
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'textarea', ...extras })

export const numberField = (
  key: string,
  label: string,
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'number', ...extras })

export const switchField = (
  key: string,
  label: string,
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'switch', ...extras })

export const selectField = (
  key: string,
  label: string,
  options: PropField['options'],
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'select', options, ...extras })

export const colorField = (
  key: string,
  label: string,
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'color', ...extras })

export const iconField = (
  key = 'icon',
  label = '图标',
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'icon', ...extras })

export const optionsField = (
  key = 'options',
  label = '选项',
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'options', group: '数据', ...extras })

export const columnsField = (
  key = 'columns',
  label = '列配置',
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'columns', group: '数据', ...extras })

export const rulesField = (
  key = 'rules',
  label = '校验规则',
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'rules', group: '校验', ...extras })

export const jsonField = (
  key: string,
  label: string,
  extras: FieldExtras = {}
): PropField => ({ key, label, type: 'json', group: '数据', ...extras })

/**
 * 表单字段名（配合 Form / SearchForm 自动双向绑定）
 */
export const nameField = (): PropField => ({
  key: 'name',
  label: '字段名',
  type: 'text',
  group: '数据',
  description: '在 Form 内作为表单字段标识，自动双向绑定 Form 的 model',
})

export const layoutStyle: StyleSchema = {
  layout: 'block',
  padding: '12px',
  gap: 12,
}

export const flexStyle: StyleSchema = {
  layout: 'flex',
  direction: 'column',
  align: 'stretch',
  justify: 'start',
  gap: 12,
  padding: '12px',
}

export const gridStyle: StyleSchema = {
  layout: 'grid',
  columns: 2,
  gap: 12,
  padding: '12px',
}

export const controlStyle: StyleSchema = {
  width: '100%',
}

/**
 * 生成静态枚举选项
 */
export function staticOptions(labels: string[]) {
  return labels.map((label) => ({
    label,
    value: label,
  }))
}
