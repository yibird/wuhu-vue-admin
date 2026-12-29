<template>
  <View :full="false" class="bg-page p-10 overflow-hidden">
    <div class="page-view flex flex-col gap-12">
      <Overview :items="cards" :loading="loading" />
      <Statistics :loading="loading" />
      <GoalProgress :loading="loading" />
      <div
        class="grid grid-cols-1 gap-12 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_400px]"
      >
        <main class="min-w-0 flex flex-col gap-12">
          <VisitStatistics :loading="loading" />
          <LazyContainer once root-margin="240px 0px">
            <template #placeholder>
              <Card title="转化漏斗">
                <a-skeleton active :paragraph="{ rows: 6 }" />
              </Card>
            </template>
            <ConversionFunnel :loading="loading" />
          </LazyContainer>
          <LazyContainer once root-margin="240px 0px">
            <template #placeholder>
              <Card title="异常预警">
                <a-skeleton active :paragraph="{ rows: 6 }" />
              </Card>
            </template>
            <RiskAlerts :loading="loading" />
          </LazyContainer>
          <LazyContainer once root-margin="240px 0px">
            <template #placeholder>
              <Card title="渠道转化效果">
                <a-skeleton active :paragraph="{ rows: 6 }" />
              </Card>
            </template>
            <ChannelPerformance :loading="loading" />
          </LazyContainer>
        </main>
        <aside class="min-w-0 flex flex-col gap-12">
          <HotSearch :loading="loading" />
          <HotItems :loading="loading" />
          <LazyContainer once root-margin="240px 0px">
            <template #placeholder>
              <Card title="流量来源">
                <a-skeleton active :paragraph="{ rows: 5 }" />
              </Card>
            </template>
            <TrafficSource :loading="loading" />
          </LazyContainer>
          <LazyContainer once root-margin="240px 0px">
            <template #placeholder>
              <Card title="成交排行">
                <a-skeleton active :paragraph="{ rows: 6 }" />
              </Card>
            </template>
            <SalesRanking :loading="loading" />
          </LazyContainer>
        </aside>
      </div>
    </div>
  </View>
</template>

<script lang="ts" setup>
import { LazyContainer } from '@wuhu-vue-ui/lazy-container'
import { Card } from '@/components'
import { useLoading } from '@/hooks'
import {
  Overview,
  Statistics,
  GoalProgress,
  VisitStatistics,
  ConversionFunnel,
  RiskAlerts,
  ChannelPerformance,
  HotSearch,
  HotItems,
  TrafficSource,
  SalesRanking,
} from './components'
import { cards } from './config'

const { loading } = useLoading()
</script>

<style lang="less" scoped>
.page-view {
  background-image:
    radial-gradient(
      1100px 520px at -10% -8%,
      rgb(var(--w-color-primary) / 12%),
      transparent 70%
    ),
    radial-gradient(
      900px 460px at 108% -6%,
      rgb(var(--w-color-primary) / 9%),
      transparent 72%
    );
  background-repeat: no-repeat;
}
</style>
