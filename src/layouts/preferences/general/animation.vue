<template>
  <div>
    <a-divider>动画</a-divider>
    <ConfigItem title="页面切换进度条">
      <a-switch v-model:checked="store.animation.enableProgressBar" />
    </ConfigItem>
    <ConfigItem title="页面切换 Loading">
      <a-switch v-model:checked="store.animation.enablePageLoading" />
    </ConfigItem>
    <ConfigItem title="Loading 动画">
      <a-select
        v-model:value="store.animation.loadingAnimation"
        :options="loadingAnimationOptions"
        class="w-180"
      />
    </ConfigItem>
    <ConfigItem title="页面切换动画">
      <a-select
        v-model:value="store.animation.pageAnimation"
        :options="pageAnimationOptions"
        class="w-180"
      />
    </ConfigItem>
    <ConfigItem title="页面动画模式">
      <a-select
        v-model:value="store.animation.pageAnimationMode"
        :options="pageAnimationModeOptions"
        class="w-180"
      />
    </ConfigItem>
  </div>
</template>
<script lang="ts" setup>
import { appStore } from '@/store'
import {
  pageAnimationOptions,
  loadingAnimationOptions,
  pageAnimationModeOptions,
} from '@/config'
import { ConfigItem } from '../components'

const store = appStore()
</script>
