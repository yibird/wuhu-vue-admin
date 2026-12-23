import { loadMaterials } from './persistence'
import { componentRegistry } from './registry'
import { setupBuiltinActions } from './runtime'
import type { ComponentDefinition, MaterialSchema } from './schema/types'

let installed = false

/**
 * 初始化低代码平台纯内核（幂等）：
 * 内核不反向依赖具体 UI Widget 目录，由外部入口按需注入 Widget 集合或调用注册器。
 */
export function setupLowCodePlatform(widgets?: ComponentDefinition[]) {
  if (widgets?.length) {
    for (const definition of widgets) {
      componentRegistry.register(definition)
    }
  }
  if (installed) return
  installed = true
  setupBuiltinActions()
  for (const material of loadMaterials()) {
    componentRegistry.registerMaterial(material)
  }
}

/**
 * 恢复 Schema 内随应用携带的远程物料清单（用于运行时页面或导入 Schema）
 */
export function restoreSchemaMaterials(materials?: MaterialSchema[]) {
  if (!materials?.length) return
  for (const material of materials) {
    if (!componentRegistry.has(material.type)) {
      componentRegistry.registerMaterial(material)
    }
  }
}
