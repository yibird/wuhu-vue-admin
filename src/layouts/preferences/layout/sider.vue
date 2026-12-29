<template>
  <div>
    <a-divider>侧边栏</a-divider>
    <ConfigItem title="显示侧边栏">
      <a-switch v-model:checked="sider.show" :disabled="isHorizontalMode" />
    </ConfigItem>
    <ConfigItem title="折叠菜单">
      <a-switch
        v-model:checked="sider.collapsed"
        :disabled="isSiderControlsDisabled"
      />
    </ConfigItem>
    <ConfigItem title="宽度">
      <a-input-number
        v-model:value="sider.width"
        :min="100"
        :max="360"
        :disabled="isSiderControlsDisabled"
      />
    </ConfigItem>
    <ConfigItem title="收缩宽度">
      <a-input-number
        v-model:value="sider.collapsedWidth"
        :min="50"
        :max="80"
        :disabled="isSiderControlsDisabled || isSplitMode"
      />
    </ConfigItem>
    <ConfigItem title="显示Logo">
      <a-switch
        v-model:checked="sider.showLogo"
        :disabled="isSiderControlsDisabled || isMixMode"
      />
    </ConfigItem>
    <ConfigItem title="启用菜单搜索">
      <a-switch
        v-model:checked="sider.showSearch"
        :disabled="isSiderControlsDisabled"
      />
    </ConfigItem>
  </div>
</template>
<script lang="ts" setup>
import { MENU_MODE } from '@/constants'
import { useAppStore } from '@/store'
import { ConfigItem } from '../components'

const { app, sider } = useAppStore()

const isHorizontalMode = computed(
  () => app.value.menuMode === MENU_MODE.Horizontal
)
const isMixMode = computed(() => app.value.menuMode === MENU_MODE.Mix)
const isSplitMode = computed(() => app.value.menuMode === MENU_MODE.Split)
const isSiderControlsDisabled = computed(
  () => !sider.value.show || isHorizontalMode.value
)
</script>
