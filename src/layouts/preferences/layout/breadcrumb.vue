<template>
  <div>
    <a-divider>面包屑</a-divider>
    <ConfigItem title="启用收缩/展开侧边栏">
      <a-switch
        :checked="sider.showCollapse !== false"
        :disabled="!canToggleCollapse"
        @update:checked="onCollapseButtonChange"
      />
    </ConfigItem>
    <ConfigItem title="开启面包屑导航">
      <a-switch
        v-model:checked="header.showBreadcrumb"
        :disabled="!canShowBreadcrumb"
      />
    </ConfigItem>
    <ConfigItem title="显示面包屑图标">
      <a-switch
        v-model:checked="header.showBreadCrumbIcon"
        :disabled="!canShowBreadcrumb || !header.showBreadcrumb"
      />
    </ConfigItem>
  </div>
</template>
<script lang="ts" setup>
import { MENU_MODE } from '@/constants'
import { useAppStore } from '@/store'
import { ConfigItem } from '../components'

const { app, sider, header } = useAppStore()

const isVerticalOrSplit = computed(
  () =>
    app.value.menuMode === MENU_MODE.Vertical ||
    app.value.menuMode === MENU_MODE.Split
)
const canToggleCollapse = computed(
  () =>
    header.value.show &&
    sider.value.show &&
    app.value.menuMode !== MENU_MODE.Horizontal
)
const canShowBreadcrumb = computed(
  () => header.value.show && isVerticalOrSplit.value
)

function onCollapseButtonChange(checked: boolean) {
  sider.value.showCollapse = checked
}
</script>
