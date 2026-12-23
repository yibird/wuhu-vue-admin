<template>
  <!-- 手机模型壳 -->
  <div
    v-if="mode === 'mobile'"
    class="device-shell device-shell-mobile mx-auto min-h-0 w-full flex flex-col"
    :class="
      scrollableScreen
        ? ['h-full flex-1', maxHeightClass]
        : growHeight
          ? 'min-h-660 flex-1 shrink-0'
          : 'min-h-600 shrink-0'
    "
    @click.self="emits('background-click')"
  >
    <div
      class="device-screen device-screen-mobile min-h-0 flex flex-1 flex-col overflow-hidden bg-container"
      @click.self="emits('background-click')"
    >
      <!-- 顶部状态栏 + 灵动岛 -->
      <div
        class="relative flex flex-none items-center justify-between px-18 pb-6 pt-10 text-11px text-main select-none"
        @click.stop="emits('background-click')"
      >
        <span class="font-600 tabular-nums">{{ statusTime }}</span>
        <span
          class="device-island pointer-events-none absolute left-1/2 top-8 -translate-x-1/2"
          aria-hidden="true"
        />
        <span class="flex items-center gap-4 text-secondary">
          <Icon name="i-lucide:signal" :size="12" />
          <Icon name="i-lucide:wifi" :size="12" />
          <Icon name="i-lucide:battery-full" :size="13" />
        </span>
      </div>

      <!-- 移动端导航栏 -->
      <div
        class="flex flex-none items-center justify-center b-b-1-secondary px-14 py-9 select-none"
        @click.stop="emits('background-click')"
      >
        <span class="max-w-260 truncate text-14px text-main font-600">
          {{ title }}
        </span>
      </div>

      <!-- 屏幕主体内容 -->
      <div
        data-canvas-scroll-body
        class="min-h-0 flex-1"
        :class="
          scrollableScreen
            ? 'overflow-x-hidden overflow-y-auto'
            : 'flex flex-col'
        "
        @contextmenu="emits('background-contextmenu', $event)"
      >
        <div
          class="min-h-full flex flex-1 flex-col"
          :class="bodyClass"
          @click.self="emits('background-click')"
        >
          <slot />
        </div>
      </div>

      <!-- 固定底部操作栏（可选） -->
      <div
        v-if="$slots.footer"
        class="flex-none b-t-1-secondary bg-container px-16 py-10"
      >
        <slot name="footer" />
      </div>

      <!-- 底部 Home 指示条 -->
      <div
        class="flex flex-none justify-center bg-container pb-8 pt-6 select-none"
        @click.stop="emits('background-click')"
      >
        <span class="h-4 w-112 rounded-full bg-main/22" />
      </div>
    </div>
  </div>

  <!-- 平板模型壳 -->
  <div
    v-else-if="mode === 'tablet'"
    class="device-shell device-shell-tablet mx-auto min-h-0 w-full flex flex-col"
    :class="
      scrollableScreen
        ? ['h-full flex-1', maxHeightClass]
        : growHeight
          ? 'min-h-660 flex-1 shrink-0'
          : 'min-h-560 shrink-0'
    "
    @click.self="emits('background-click')"
  >
    <span class="device-tablet-camera" aria-hidden="true" />
    <div
      class="device-screen device-screen-tablet min-h-0 flex flex-1 flex-col overflow-hidden bg-container"
      @click.self="emits('background-click')"
    >
      <!-- 平板顶部状态栏 -->
      <div
        class="flex flex-none items-center justify-between b-b-1-secondary bg-fill/40 px-18 py-7 text-11px text-secondary select-none"
        @click.stop="emits('background-click')"
      >
        <span class="font-600 text-main tabular-nums">{{ statusTime }}</span>
        <span class="max-w-320 truncate text-12px text-main font-600">
          {{ title }}
        </span>
        <span class="flex items-center gap-5">
          <Icon name="i-lucide:wifi" :size="12" />
          <Icon name="i-lucide:battery-full" :size="13" />
        </span>
      </div>

      <!-- 屏幕主体内容 -->
      <div
        data-canvas-scroll-body
        class="min-h-0 flex-1"
        :class="
          scrollableScreen
            ? 'overflow-x-hidden overflow-y-auto'
            : 'flex flex-col'
        "
        @contextmenu="emits('background-contextmenu', $event)"
      >
        <div
          class="min-h-full flex flex-1 flex-col"
          :class="bodyClass"
          @click.self="emits('background-click')"
        >
          <slot />
        </div>
      </div>

      <!-- 固定底部操作栏（可选） -->
      <div
        v-if="$slots.footer"
        class="flex-none b-t-1-secondary bg-container px-20 py-12"
      >
        <slot name="footer" />
      </div>

      <!-- 底部平板指示条 -->
      <div
        class="flex flex-none justify-center bg-container pb-7 pt-5 select-none"
        @click.stop="emits('background-click')"
      >
        <span class="h-4 w-148 rounded-full bg-main/18" />
      </div>
    </div>
  </div>

  <!-- 桌面端 / 自定义尺寸卡片 -->
  <div
    v-else
    class="min-h-0 flex flex-col rounded-4 bg-container shadow-card"
    :class="[
      mode === 'custom'
        ? 'max-h-full overflow-hidden'
        : scrollableScreen
          ? growHeight
            ? 'h-full flex-1 overflow-hidden'
            : 'max-h-full overflow-hidden'
          : growHeight
            ? 'min-h-full flex-1'
            : '',
    ]"
    :style="customCardStyle"
    @click.self="emits('background-click')"
  >
    <div
      data-canvas-scroll-body
      class="min-h-0 flex-1"
      :class="
        scrollableScreen || mode === 'custom'
          ? 'overflow-x-hidden overflow-y-auto'
          : 'flex flex-col'
      "
      @contextmenu="emits('background-contextmenu', $event)"
    >
      <div
        class="min-h-full flex flex-1 flex-col"
        :class="bodyClass"
        @click.self="emits('background-click')"
      >
        <slot />
      </div>
    </div>
    <div v-if="$slots.footer" class="flex-none b-t-1-secondary px-24 py-14">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { useIntervalFn } from '@vueuse/core'
import dayjs from 'dayjs'
import { Icon } from '@/components/icon'
import type { DesignerViewport } from '../useFormDesigner'

const props = withDefaults(
  defineProps<{
    /**
     * @desc 当前设备视图模式
     */
    mode: DesignerViewport
    /**
     * @desc 设备顶栏展示的表单标题
     */
    title?: string
    /**
     * @desc 内容容器内边距类名
     */
    bodyClass?: string
    /**
     * @desc 自定义模式下的卡片高度
     */
    customHeight?: number
    /**
     * @desc 是否撑满外层视口高度（设计器画布用）
     * @default false
     */
    growHeight?: boolean
    /**
     * @desc 白色内容区是否固定边界并内部滚动
     * @default false
     */
    scrollableScreen?: boolean
    /**
     * @desc 手机/平板模型壳在内部滚动模式下的最大高度类名
     * @default 'max-h-full'
     */
    maxHeightClass?: string
  }>(),
  {
    title: '审批表单',
    bodyClass: 'p-20',
    customHeight: 640,
    growHeight: false,
    scrollableScreen: false,
    maxHeightClass: 'max-h-full',
  }
)

const emits = defineEmits<{
  'background-click': []
  'background-contextmenu': [event: MouseEvent]
}>()

const statusTime = shallowRef(dayjs().format('HH:mm'))
useIntervalFn(() => {
  statusTime.value = dayjs().format('HH:mm')
}, 10_000)

const customCardStyle = computed(() =>
  props.mode === 'custom' ? { height: `${props.customHeight}px` } : undefined
)
</script>

<style scoped>
.device-shell {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  background: linear-gradient(145deg, #2b3342 0%, #1c222d 100%);
  border: 1px solid rgb(15 23 42 / 14%);
  box-shadow:
    0 20px 44px rgb(15 23 42 / 16%),
    0 4px 14px rgb(15 23 42 / 8%),
    inset 0 0 0 1px rgb(255 255 255 / 14%);
}

:global([data-theme='dark']) .device-shell {
  background: linear-gradient(145deg, #1b2230 0%, #0f141c 100%);
  border-color: rgb(148 163 184 / 24%);
  box-shadow:
    0 24px 56px rgb(0 0 0 / 58%),
    0 6px 18px rgb(0 0 0 / 38%),
    inset 0 0 0 1px rgb(148 163 184 / 16%);
}

.device-shell-mobile {
  padding: 9px;
  border-radius: 38px;
}

.device-screen-mobile {
  border-radius: 29px;
}

.device-island {
  width: 76px;
  height: 18px;
  background: #141923;
  border-radius: 999px;
}

.device-shell-tablet {
  padding: 12px;
  border-radius: 24px;
}

.device-screen-tablet {
  border-radius: 13px;
}

.device-tablet-camera {
  position: absolute;
  top: 5px;
  left: 50%;
  width: 5px;
  height: 5px;
  background: rgb(148 163 184 / 45%);
  border-radius: 999px;
  transform: translateX(-50%);
}
</style>
