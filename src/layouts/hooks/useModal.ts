import { useGlobalSearch, useLockScreen } from '../config'
import { useGlobalShortcuts, usePreferences } from '../preferences'

export function useModal() {
  const { preferencesOpen, closePreferences } = usePreferences()
  const { searchOpen } = useGlobalSearch()
  const { lockOpen } = useLockScreen()

  // 必须在 setup 作用域内注册，确保退出登录卸载 Layout 时自动清理全局 keydown 监听
  useGlobalShortcuts()

  return { preferencesOpen, searchOpen, lockOpen, closePreferences }
}
