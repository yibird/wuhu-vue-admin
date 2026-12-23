import type { Component, ShallowRef } from 'vue'
import type { BundleSchema, ComponentDefinition } from '../schema/types'

/**
 * 物料加载生命周期状态
 */
export type MaterialStatus = 'idle' | 'loading' | 'ready' | 'error'

/**
 * 物料运行时加载诊断信息
 */
export interface MaterialLoadState {
  status: MaterialStatus
  error?: string
  attempts: number
  loadedAt?: number
  durationMs?: number
}

/**
 * 注册表中的组件条目
 */
export interface RegisteredComponent {
  definition: ComponentDefinition
  component?: Component
  bundle?: BundleSchema
  /**
   * 细粒度响应式加载状态（供画布节点与物料中心实时感知）
   */
  state: ShallowRef<MaterialLoadState>
}
