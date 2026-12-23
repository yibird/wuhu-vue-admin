import type { Scrollbar } from '@wuhu-vue-ui/scrollbar'
import { useAppStore } from '@/store'

export function useLayout() {
  const scrollbarRef =
    useTemplateRef<InstanceType<typeof Scrollbar>>('scrollbarRef')
  const { header, tabs } = useAppStore()

  const fixedHeader = computed(() => header.value.fixed)
  const showTabs = computed(() => tabs.value.show)
  const headerOffset = computed(() =>
    !fixedHeader.value ? 0 : showTabs.value ? 90 : 50
  )

  const contentStyle = computed(() => ({
    'min-height':
      headerOffset.value > 0 ? `calc(100% - ${headerOffset.value}px)` : '100%',
  }))
  const routeLoadingStyle = computed(() => ({
    top: `${headerOffset.value}px`,
  }))
  const resetScroll = () => {
    scrollbarRef.value?.setScrollTop(0)
  }

  return {
    fixedHeader,
    showTabs,
    contentStyle,
    routeLoadingStyle,
    resetScroll,
  }
}
