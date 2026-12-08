<template>
  <div class="flex-between-center w-full gap-10">
    <!-- 左侧：设备预设 + 尺寸控制 -->
    <div class="flex-y-center gap-6">
      <div class="lc-toolbar-group">
        <a-tooltip
          v-for="preset in quickPresets"
          :key="preset.value"
          :title="`${preset.label} (${preset.width}×${preset.height})`"
        >
          <button
            class="lc-toolbar-btn"
            :class="{
              'is-active': designer.previewDevice.value === preset.value,
            }"
            type="button"
            @click="designer.setDevice(preset.value)"
          >
            <Icon :name="preset.icon" :size="14" />
          </button>
        </a-tooltip>
      </div>

      <div class="lc-toolbar-group">
        <a-input-number
          :value="deviceSize.width"
          class="w-72px"
          :controls="false"
          :min="240"
          :max="4000"
          @change="onWidthChange"
        />
        <span class="text-12px text-muted">×</span>
        <a-input-number
          :value="deviceSize.height"
          class="w-72px"
          :controls="false"
          :min="240"
          :max="4000"
          @change="onHeightChange"
        />
        <a-tooltip title="横竖屏切换">
          <button
            class="lc-toolbar-btn"
            type="button"
            @click="designer.rotateDevice()"
          >
            <Icon name="i-lucide:rotate-cw" :size="13" />
          </button>
        </a-tooltip>
      </div>
    </div>

    <!-- 右侧：缩放、网格、适应与全屏 -->
    <div class="lc-toolbar-group">
      <a-tooltip title="缩小 (Ctrl+滚轮)">
        <button class="lc-toolbar-btn" type="button" @click="view.zoomOut()">
          <Icon name="i-lucide:minus" :size="13" />
        </button>
      </a-tooltip>
      <a-tooltip title="恢复 100%">
        <button
          class="lc-toolbar-btn min-w-44 text-11px font-500"
          type="button"
          @click="view.resetZoom()"
        >
          {{ Math.round(view.zoom.value * 100) }}%
        </button>
      </a-tooltip>
      <a-tooltip title="放大">
        <button class="lc-toolbar-btn" type="button" @click="view.zoomIn()">
          <Icon name="i-lucide:plus" :size="13" />
        </button>
      </a-tooltip>

      <span class="lc-toolbar-divider" />

      <a-tooltip title="适应视口">
        <button class="lc-toolbar-btn" type="button" @click="view.fit()">
          <Icon name="i-lucide:scan" :size="13" />
        </button>
      </a-tooltip>
      <a-tooltip :title="view.showGrid.value ? '隐藏点阵网格' : '显示点阵网格'">
        <button
          class="lc-toolbar-btn"
          :class="{ 'is-active': view.showGrid.value }"
          type="button"
          @click="view.showGrid.value = !view.showGrid.value"
        >
          <Icon name="i-lucide:grid-3x3" :size="13" />
        </button>
      </a-tooltip>

      <span class="lc-toolbar-divider" />

      <a-tooltip :title="fullscreen ? '退出专注画布' : '专注画布'">
        <button
          class="lc-toolbar-btn"
          :class="{ 'is-active': fullscreen }"
          type="button"
          @click="emits('toggle-fullscreen')"
        >
          <Icon
            :name="fullscreen ? 'i-lucide:minimize-2' : 'i-lucide:maximize-2'"
            :size="13"
          />
        </button>
      </a-tooltip>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'
import { useDesignerContext } from '../../hooks'
import { DEVICE_PRESETS } from '../../types'
import type { CanvasViewApi } from '../../hooks'

defineProps<{ view: CanvasViewApi; fullscreen: boolean }>()
const emits = defineEmits<{ 'toggle-fullscreen': [] }>()

const designer = useDesignerContext()
const deviceSize = computed(() => designer.deviceSize.value)
const quickPresets = DEVICE_PRESETS.filter((item) => item.value !== 'custom')

function onWidthChange(value: number | string | null) {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return
  designer.setDeviceSize({ width: num })
}

function onHeightChange(value: number | string | null) {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return
  designer.setDeviceSize({ height: num })
}
</script>

<style scoped lang="less">
.lc-toolbar-group {
  display: inline-flex;
  gap: 3px;
  align-items: center;
  padding: 3px 4px;
  background: rgb(var(--w-bg-secondary));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 7px;
}

.lc-toolbar-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 5px;
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 8%);
  }

  &.is-active {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-bg-container));
    box-shadow: 0 1px 2px rgb(15 23 42 / 8%);
  }
}

.lc-toolbar-divider {
  width: 1px;
  height: 14px;
  margin: 0 2px;
  background: rgb(var(--w-border-regular));
}
</style>
