<template>
  <div class="table-plus-toolbar">
    <slot name="extra" />

    <Setting v-if="showSetting" />
    <Refresh v-if="showRefresh" />
    <ColumnSetting v-if="showColumnSetting" />
    <AdvancedFilter v-if="showFilter" />
    <ExportTable v-if="showExport" />
    <FullScreen v-if="showFullscreen" />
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

const {
  showSetting,
  showRefresh,
  showColumnSetting,
  showFilter,
  showExport,
  showFullscreen,
} = useContext()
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
