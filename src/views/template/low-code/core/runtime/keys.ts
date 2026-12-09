import type { InjectionKey, Ref } from 'vue'
import type { RuntimeApi } from './runtime'

/**
 * Form 容器向子控件暴露的上下文：自动双向绑定表单模型
 */
export interface FormRuntimeContext {
  model: Ref<Record<string, unknown>>
}

export const FORM_CONTEXT_KEY: InjectionKey<FormRuntimeContext> = Symbol(
  'low-code-form-context'
)

/**
 * 节点渲染上下文（供容器/弹窗/表单/表格在设计态与运行态区分渲染并注册组件方法）
 */
export interface NodeRenderContext {
  nodeId: Ref<string>
  mode: 'design' | 'runtime'
}

export const NODE_CONTEXT_KEY: InjectionKey<NodeRenderContext> = Symbol(
  'low-code-node-context'
)

/**
 * Runtime API 注入 key
 */
export const RUNTIME_KEY: InjectionKey<RuntimeApi> = Symbol('low-code-runtime')
