<template>
  <Card
    v-if="item"
    v-bind="$attrs"
    variant="outlined"
    size="small"
    class="page-enter group relative overflow-hidden rounded-8 shadow-xs transition-all hover:(-translate-y-2 shadow-lg) focus-visible:(-translate-y-2 shadow-lg outline-2 outline-primary/48 outline-offset-2)"
    tabindex="0"
    :styles="{ body: { padding: '14px' } }"
  >
    <a-skeleton :loading="loading" active :paragraph="{ rows: 2 }">
      <div class="flex items-start justify-between gap-12">
        <div class="min-w-0">
          <div class="truncate text-sm text-main font-700">
            {{ item.title }}
          </div>
          <div class="mt-4 text-xs text-secondary">{{ item.description }}</div>
        </div>
        <ItemExtra v-model:period="period" />
      </div>

      <div class="mt-16 flex items-end justify-between gap-12">
        <div class="min-w-0">
          <div
            class="tabular-nums text-3xl text-main font-800 leading-none tracking-tight"
          >
            <NumberTicker :value="periodValue" />
          </div>
          <div class="mt-10 flex items-center gap-6 text-xs text-secondary">
            <span>累计</span>
            <span class="tabular-nums text-sm text-main font-700">
              <NumberTicker :value="item.totalValue" />
            </span>
          </div>
        </div>
        <div
          class="analysis-overview-icon size-44 flex shrink-0 items-center justify-center rounded-10 b-1-primary/15 transition-[transform] duration-200 ease-[var(--w-motion-ease)] group-hover:(-translate-y-1 scale-104) group-focus-visible:(-translate-y-1 scale-104)"
        >
          <img :src="item.icon" alt="" class="size-26" />
        </div>
      </div>
    </a-skeleton>
  </Card>
</template>

<script lang="ts" setup>
import { Card } from '@/components'
import { NumberTicker } from '@wuhu-vue-ui/number-ticker'
import ItemExtra from './item-extra.vue'
import type { CardItemProps, StatPeriod } from './types.ts'

defineOptions({ inheritAttrs: false })

const { item, loading = false } = defineProps<CardItemProps>()

const period = shallowRef<StatPeriod>('year')
const periodValue = computed(() => item?.values[period.value] ?? 0)
</script>

<style lang="less" scoped>
.analysis-overview-icon {
  background: linear-gradient(
    135deg,
    rgb(var(--w-color-primary) / 12%),
    rgb(var(--w-color-primary) / 4%)
  );
}
</style>
