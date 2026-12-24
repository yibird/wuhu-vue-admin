<template>
  <div class="table-plus-toolbar">
    <slot name="extra" />

    <component
      :is="TOOLBAR_COMPONENT_MAP[item]"
      v-for="item in toolbarItems"
      :key="item"
    />
  </div>
</template>

<script lang="ts" setup>
import Setting from './setting/index.vue'
import Refresh from './refresh.vue'
import ColumnSetting from './column-setting/index.vue'
import AdvancedFilter from './filter/index.vue'
import ExportTable from './export/index.vue'
import FullScreen from './full-screen.vue'
import { useContext } from '../../../context'
import type { Component } from 'vue'
import type { TablePlusToolbarItem } from '../../../types'

const TOOLBAR_COMPONENT_MAP: Record<TablePlusToolbarItem, Component> = {
  setting: Setting,
  refresh: Refresh,
  columnSetting: ColumnSetting,
  filter: AdvancedFilter,
  export: ExportTable,
  fullscreen: FullScreen,
}

const { toolbarItems } = useContext()
</script>

<style lang="less">
.table-plus-toolbar {
  display: flex;
  gap: 10px;
  align-items: center;

  &-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    overflow: hidden;
    cursor: pointer;
    outline: none;
    background-color: transparent;
    border: none;
    border-radius: 4px;

    &:hover {
      background-color: #eee;
    }

    &:active {
      background-color: #ddd;
    }
  }
}
</style>
