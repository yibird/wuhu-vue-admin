import { appStore } from '@/store'
import { PAGE_ANIMATION_MODE } from '@/constants'

export function useTransition() {
  const store = appStore()

  const pageAnimation = computed(() => store.animation.pageAnimation)
  const pageAnimationMode = computed<'in-out' | 'out-in' | undefined>(() => {
    const mode = store.animation.pageAnimationMode
    if (mode === PAGE_ANIMATION_MODE.DEFAULT) return undefined
    return mode
  })

  return {
    pageAnimation,
    pageAnimationMode,
  }
}
