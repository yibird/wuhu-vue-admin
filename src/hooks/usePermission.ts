import { permissionStore, usePermissionStore } from '@/store'

export const PERMISSION_ALL = '*'

/**
 * 权限数组到 Set 的缓存。权限列表 getter 在依赖不变时返回同一数组引用,
 * 以数组引用为键缓存 Set,避免指令 updated 等高频路径重复构建。
 */
const permissionSetCache = new WeakMap<readonly string[], ReadonlySet<string>>()

function toPermissionSet(permissions: readonly string[]) {
  const cached = permissionSetCache.get(permissions)
  if (cached) return cached
  const set = new Set(permissions)
  permissionSetCache.set(permissions, set)
  return set
}

function matchAnyPermission(
  permissionSet: ReadonlySet<string>,
  value: string | string[]
) {
  if (Array.isArray(value)) {
    if (value.length === 0) return false
    if (permissionSet.has(PERMISSION_ALL)) return true
    return value.some((item) => permissionSet.has(item))
  }
  if (!value) return false
  if (permissionSet.has(PERMISSION_ALL)) return true
  return permissionSet.has(value)
}

/**
 * 校验权限
 *
 * @param value 权限字符串或权限数组(数组代表满足其一即可)
 * @returns 是否拥有权限
 */
export function hasPermissionValue(value: string | string[]) {
  const permissionSet = toPermissionSet(permissionStore().permissions)
  return matchAnyPermission(permissionSet, value)
}

export function usePermission() {
  const { permissions } = usePermissionStore()

  const permissionSet = computed(() => toPermissionSet(permissions.value))

  /**
   * 校验是否拥有指定权限
   *
   * @param permission 权限字符串或权限数组（数组代表只要满足其中一个即可）
   * @returns 是否拥有指定权限
   */
  const hasPermission = (permission: string | string[]) => {
    return matchAnyPermission(permissionSet.value, permission)
  }

  /**
   * 校验是否拥有所有指定权限
   *
   * @param values 权限数组
   * @returns 是否拥有所有指定权限
   */
  const hasEveryPermission = (values: string[]): boolean => {
    if (values.length === 0) return false
    if (permissionSet.value.has(PERMISSION_ALL)) return true
    return values.every((p) => permissionSet.value.has(p))
  }

  return {
    permissions,
    hasPermission,
    hasEveryPermission,
  }
}
