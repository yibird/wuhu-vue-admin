import { markRaw } from 'vue'
import { defineStore, storeToRefs } from 'pinia'
import { treeToList } from '@zhouchengfeng/okay'
import { isMenu, isMenuPermission, normalizePath } from '@/router/utils'
import type { IMenu } from '#/config'
import type { PermissionStoreState } from './types'

export const permissionStore = defineStore('wuhu-vue-admin:permission', {
  state: (): PermissionStoreState => {
    return {
      menus: [],
    }
  },
  getters: {
    /**
     * 扁平化菜单,用于简化查找菜单
     */
    flatMenus(): IMenu[] {
      return treeToList(this.menus)
    },
    /**
     * 获取菜单路由
     * @returns
     */
    flatRoutes(): IMenu[] {
      return this.flatMenus.filter((item) => isMenu(item))
    },
    /**
     * 权限列表,由后端下发的权限码与菜单声明的权限合并而成
     */
    permissions(): string[] {
      const codes: string[] = []
      for (const item of this.flatMenus) {
        if (isMenuPermission(item)) {
          codes.push(item.permission)
        }
      }
      return codes
    },
    /**
     * 菜单缓存,提供根据id和path查找菜单的映射
     * @returns 包含idMap和pathMap的对象
     */
    menuCache() {
      const idMap: Record<string, IMenu> = {}
      const pathMap: Record<string, IMenu> = {}
      for (const menu of this.flatMenus) {
        Reflect.set(idMap, menu.id, menu)
        if (isMenu(menu)) {
          Reflect.set(pathMap, normalizePath(menu.path), menu)
        } else if (menu.path) {
          Reflect.set(pathMap, menu.path, menu)
        }
      }
      return { idMap, pathMap }
    },
  },
  actions: {
    setMenus(menus: IMenu[]) {
      this.menus = markRaw(menus)
    },
    clear() {
      this.$reset()
    },
  },
})

export const usePermissionStore = () => {
  const store = permissionStore()
  return { ...store, ...storeToRefs(store) }
}
