import { Gantt as WuGantt, type GanttInstance } from '@wuhu-vue-ui/gantt'
import {
  computed,
  defineComponent,
  h,
  shallowRef,
  useAttrs,
  useSlots,
} from 'vue'
import type { Component } from 'vue'
import './styles.less'

const InternalGantt = WuGantt as Component

const WrappedGantt = defineComponent({
  name: 'Gantt',
  inheritAttrs: false,
  setup(_, { expose }) {
    const attrs = useAttrs()
    const slots = useSlots()
    const ganttRef = shallowRef<GanttInstance | null>(null)

    const ganttProps = computed(() => ({
      ...attrs,
      height: attrs.height ?? '100%',
      emptyText: attrs.emptyText ?? '暂无甘特图数据',
      ref: ganttRef,
    }))

    expose({
      get rows() {
        return ganttRef.value?.rows ?? []
      },
      get scrollRef() {
        return ganttRef.value?.scrollRef
      },
      scrollToDate: (...args: Parameters<GanttInstance['scrollToDate']>) =>
        ganttRef.value?.scrollToDate(...args),
      scrollToToday: () => ganttRef.value?.scrollToToday(),
      scrollToTask: (id: Parameters<GanttInstance['scrollToTask']>[0]) =>
        ganttRef.value?.scrollToTask(id) ?? Promise.resolve(),
      getTaskById: (id: Parameters<GanttInstance['getTaskById']>[0]) =>
        ganttRef.value?.getTaskById(id),
    })

    return () => h(InternalGantt, ganttProps.value, slots)
  },
})

export default WrappedGantt as typeof WuGantt
