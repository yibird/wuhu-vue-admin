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
} from '../registry'
import { controlMaterialDefinitions } from './controls'
import { displayMaterialDefinitions } from './display'
import { layoutMaterialDefinitions } from './layout'

export { INLINE_MATERIAL_TEMPLATE, ONLINE_MATERIAL_PRESETS } from './presets'
export type { MaterialPreset } from './presets'

/**
 * 左侧组件面板分类展示顺序
 */
export const MATERIAL_CATEGORY_ORDER = [
  '布局',
  '基础控件',
  '展示',
  '数据展示',
  '远程物料',
  '物料',
]

let installed = false

/**
 * 注册平台内置物料并安装全局运行时桥（幂等）
 */
export function setupBuiltinMaterials() {
  if (installed) return
  installed = true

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

  for (const definition of [
    ...layoutMaterialDefinitions,
    ...controlMaterialDefinitions,
    ...displayMaterialDefinitions,
  ]) {
    componentRegistry.register(definition)
  }
}
