import {
  computed,
  defineComponent,
  h,
  markRaw,
  nextTick,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  shallowRef,
  toRefs,
  useAttrs,
  useSlots,
  watch,
} from 'vue'

import {
  componentRegistry,
  installMaterialRuntimeBridge,
  provideMaterialVueApi,
} from '../core'
import type { ComponentDefinition } from '../core'
import { basicWidgets } from './basic'
import { chartWidgets } from './charts'
import { containerWidgets } from './containers'
import { controlWidgets } from './controls'
import { displayWidgets } from './display'

export { default as WidgetCatalog } from '../widgets/widget-catalog/index.vue'
export { INLINE_MATERIAL_TEMPLATE, ONLINE_MATERIAL_PRESETS } from './presets'
export type { WidgetCatalogGroup } from '../widgets/widget-catalog/index.vue'
export type { MaterialPreset } from './presets'
export {
  createNativeWidget,
  defineWidget,
  provideWidgetFormModel,
  useExposeWidgetMethods,
  useWidgetContext,
} from './sdk'
export type { WidgetRuntimeBridge } from './sdk'

/**
 * 物料分类展示顺序
 */
export const MATERIAL_CATEGORY_ORDER = [
  '容器布局',
  '表单控件',
  '数据展示',
  '图表可视化',
  '基础与功能',
  '远程物料',
  '物料',
]

/**
 * 平台内置标准 Widget 清单（按领域模块解耦聚合）
 */
export const widgets: ComponentDefinition[] = [
  ...containerWidgets,
  ...controlWidgets,
  ...displayWidgets,
  ...chartWidgets,
  ...basicWidgets,
]

let bridgeInstalled = false
let builtinsInstalled = false

/**
 * 注册自定义业务 Widget 扩展包（无需改动内核代码即可按模块扩展）
 */
export function registerWidgetPack(widgets: ComponentDefinition[]) {
  for (const definition of widgets) {
    componentRegistry.register(definition)
  }
}

/**
 * 安装在线/远程物料运行时桥并注册平台内置 Widget 集合（幂等）
 */
export function setupWidgets() {
  if (!bridgeInstalled) {
    bridgeInstalled = true
    installMaterialRuntimeBridge()
    provideMaterialVueApi({
      computed,
      defineComponent,
      h,
      markRaw,
      nextTick,
      onMounted,
      onUnmounted,
      reactive,
      ref,
      shallowRef,
      toRefs,
      useAttrs,
      useSlots,
      watch,
    })
  }
  if (builtinsInstalled) return
  builtinsInstalled = true
  registerWidgetPack(widgets)
}
