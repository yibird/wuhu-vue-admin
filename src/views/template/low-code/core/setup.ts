import { setupBuiltinMaterials } from './materials'
import { loadMaterials } from './persistence'
import { componentRegistry } from './registry'
import { setupBuiltinActions } from './runtime'
import type { MaterialSchema } from './schema/types'

let installed = false

/**
 * 初始化低代码平台内核（幂等）：
 * 注册内置物料 -> 注册内置动作 -> 恢复本地持久化远程物料。
 */
export function setupLowCodePlatform() {
  if (installed) return
  installed = true
  setupBuiltinMaterials()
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
