<template>
  <div
    class="lc-device-frame"
    :class="[
      props.kind ? `is-${props.kind}` : 'is-plain',
      props.landscape ? 'is-landscape' : 'is-portrait',
    ]"
  >
    <template v-if="props.kind">
      <span class="lc-device-frame__shell" aria-hidden="true" />
      <span
        v-if="props.kind === 'tablet'"
        class="lc-device-frame__camera"
        aria-hidden="true"
      />
      <span
        class="lc-device-frame__button lc-device-frame__button--power"
        aria-hidden="true"
      />
      <span
        v-if="props.kind === 'phone'"
        class="lc-device-frame__button lc-device-frame__button--action"
        aria-hidden="true"
      />
      <span
        class="lc-device-frame__button lc-device-frame__button--volume-up"
        aria-hidden="true"
      />
      <span
        class="lc-device-frame__button lc-device-frame__button--volume-down"
        aria-hidden="true"
      />
    </template>

    <div class="lc-device-frame__screen" :style="screenStyle">
      <!-- iPhone 竖屏顶部状态栏与灵动岛 -->
      <div
        v-if="props.kind === 'phone' && !props.landscape"
        class="lc-iphone-statusbar"
        aria-hidden="true"
      >
        <span class="lc-iphone-statusbar__time">9:41</span>
        <span class="lc-iphone-island">
          <span class="lc-iphone-island__lens" />
        </span>
        <span class="lc-iphone-statusbar__icons">
          <span class="lc-iphone-signal">
            <i />
            <i />
            <i />
            <i />
          </span>
          <Icon name="i-lucide:wifi" :size="13" />
          <span class="lc-iphone-battery">
            <span class="lc-iphone-battery__level" />
          </span>
        </span>
      </div>

      <!-- iPhone 横屏左侧灵动岛 -->
      <span
        v-else-if="props.kind === 'phone' && props.landscape"
        class="lc-iphone-island is-landscape"
        aria-hidden="true"
      >
        <span class="lc-iphone-island__lens" />
      </span>

      <div
        class="lc-device-frame__viewport"
        :class="{ 'is-scrollable': Boolean(props.kind) }"
        @scroll="emits('scroll')"
      >
        <slot />
      </div>

      <!-- iPhone 底部 Home 指示条 -->
      <div
        v-if="props.kind === 'phone'"
        class="lc-iphone-home"
        aria-hidden="true"
      >
        <span class="lc-iphone-home__bar" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CSSProperties } from 'vue'
import { Icon } from '@/components/icon'

/**
 * 机型外壳装饰（iPhone Pro / iPad）
 *
 * 外壳与侧边按键作为真实外框包裹固定尺寸的屏幕视口，
 * 屏幕内部独立滚动，确保手机/平板比例与真实机型一致。
 */
const props = withDefaults(
  defineProps<{
    kind?: 'phone' | 'tablet'
    landscape?: boolean
    width?: number
    height?: number
  }>(),
  { kind: undefined, landscape: false, width: undefined, height: undefined }
)

const emits = defineEmits<{
  scroll: []
}>()

const screenStyle = computed<CSSProperties | undefined>(() => {
  if (!props.kind || !props.width || !props.height) return undefined
  return {
    width: `${props.width}px`,
    height: `${props.height}px`,
  }
})
</script>

<style scoped lang="less">
.lc-device-frame {
  --lc-bezel: 0px;
  --lc-frame-radius: 12px;
  --lc-screen-radius: 4px;

  position: relative;
  width: fit-content;
  padding: var(--lc-bezel);
}

.lc-device-frame__shell {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  border-radius: var(--lc-frame-radius);
}

.lc-device-frame__screen {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  border-radius: var(--lc-screen-radius);
}

.lc-device-frame__viewport {
  position: relative;
  min-width: 0;
  min-height: 0;
}

.lc-device-frame__viewport.is-scrollable {
  flex: 1;
  overflow: hidden auto;
  scrollbar-width: thin;
}

/* 非模拟机型（PC / 宽屏自定义）保持原有画布外观 */
.is-plain {
  width: auto;
}

.is-plain .lc-device-frame__screen {
  display: block;
  overflow: visible;
}

.is-phone .lc-device-frame__screen,
.is-tablet .lc-device-frame__screen {
  overflow: hidden;
  background: rgb(var(--w-bg-container));
  box-shadow: 0 0 0 1px rgb(0 0 0 / 55%);
}

/* ---------------- iPhone Pro ---------------- */
.is-phone {
  --lc-bezel: 12px;
  --lc-frame-radius: 54px;
  --lc-screen-radius: 42px;
}

.is-phone .lc-device-frame__shell {
  background: linear-gradient(
    145deg,
    #323438 0%,
    #141518 28%,
    #0a0b0d 62%,
    #24262b 100%
  );
  box-shadow:
    0 28px 64px rgb(15 23 42 / 28%),
    0 6px 18px rgb(15 23 42 / 14%),
    0 0 0 2px #52555c,
    0 0 0 3px #1d1f23,
    inset 0 0 0 1px rgb(255 255 255 / 14%);
}

.lc-iphone-statusbar {
  position: relative;
  z-index: 3;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  padding: 0 26px;
  color: rgb(var(--w-text-main));
  pointer-events: none;
  user-select: none;
  background: rgb(var(--w-bg-container));
}

.lc-iphone-statusbar__time {
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.lc-iphone-island {
  position: absolute;
  top: 10px;
  left: 50%;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 110px;
  height: 28px;
  padding: 0 9px;
  pointer-events: none;
  background: #000;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 8%);
  transform: translateX(-50%);
}

.lc-iphone-island.is-landscape {
  top: 50%;
  left: 10px;
  flex-direction: column;
  justify-content: flex-start;
  width: 28px;
  height: 110px;
  padding: 9px 0;
  transform: translateY(-50%);
}

.lc-iphone-island__lens {
  width: 10px;
  height: 10px;
  background: radial-gradient(
    circle at 35% 35%,
    #3b4f8c 0%,
    #111827 52%,
    #020617 100%
  );
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 14%);
}

.lc-iphone-statusbar__icons {
  display: inline-flex;
  gap: 5px;
  align-items: center;
}

.lc-iphone-signal {
  display: inline-flex;
  gap: 1.5px;
  align-items: flex-end;
  height: 10px;

  & > i {
    display: block;
    width: 2.5px;
    background: currentcolor;
    border-radius: 1px;
  }

  & > i:nth-child(1) {
    height: 4px;
  }

  & > i:nth-child(2) {
    height: 6px;
  }

  & > i:nth-child(3) {
    height: 8px;
  }

  & > i:nth-child(4) {
    height: 10px;
  }
}

.lc-iphone-battery {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 22px;
  height: 11px;
  padding: 1.5px;
  border: 1.2px solid currentcolor;
  border-radius: 3px;

  &::after {
    position: absolute;
    top: 50%;
    right: -3.2px;
    width: 1.8px;
    height: 4px;
    content: '';
    background: currentcolor;
    border-radius: 0 1px 1px 0;
    opacity: 0.7;
    transform: translateY(-50%);
  }
}

.lc-iphone-battery__level {
  width: 82%;
  height: 100%;
  background: currentcolor;
  border-radius: 1.5px;
}

.lc-iphone-home {
  position: relative;
  z-index: 3;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  height: 22px;
  pointer-events: none;
  background: rgb(var(--w-bg-container));
}

.lc-iphone-home__bar {
  width: 132px;
  height: 4.5px;
  background: rgb(var(--w-text-main) / 26%);
  border-radius: 999px;
}

/* 侧边实体按键：凸出在钛金属边框外侧 */
.lc-device-frame__button {
  position: absolute;
  z-index: 0;
  display: block;
  pointer-events: none;
  background: linear-gradient(180deg, #5e626a 0%, #2a2d33 50%, #4a4e56 100%);
  box-shadow: inset 0 0 0 0.5px rgb(255 255 255 / 20%);
}

.is-phone.is-portrait .lc-device-frame__button {
  width: 3.5px;
}

.is-phone.is-portrait .lc-device-frame__button--power {
  top: 23%;
  right: -5.5px;
  height: 76px;
  border-radius: 0 2px 2px 0;
}

.is-phone.is-portrait .lc-device-frame__button--action {
  top: 14%;
  left: -5.5px;
  height: 28px;
  border-radius: 2px 0 0 2px;
}

.is-phone.is-portrait .lc-device-frame__button--volume-up {
  top: 20.5%;
  left: -5.5px;
  height: 50px;
  border-radius: 2px 0 0 2px;
}

.is-phone.is-portrait .lc-device-frame__button--volume-down {
  top: 28.5%;
  left: -5.5px;
  height: 50px;
  border-radius: 2px 0 0 2px;
}

.is-phone.is-landscape .lc-device-frame__button {
  height: 3.5px;
}

.is-phone.is-landscape .lc-device-frame__button--power {
  top: -5.5px;
  right: 23%;
  width: 76px;
  border-radius: 2px 2px 0 0;
}

.is-phone.is-landscape .lc-device-frame__button--action {
  bottom: -5.5px;
  left: 14%;
  width: 28px;
  border-radius: 0 0 2px 2px;
}

.is-phone.is-landscape .lc-device-frame__button--volume-up {
  bottom: -5.5px;
  left: 20.5%;
  width: 50px;
  border-radius: 0 0 2px 2px;
}

.is-phone.is-landscape .lc-device-frame__button--volume-down {
  bottom: -5.5px;
  left: 28.5%;
  width: 50px;
  border-radius: 0 0 2px 2px;
}

/* ---------------- iPad ---------------- */
.is-tablet {
  --lc-bezel: 20px;
  --lc-frame-radius: 34px;
  --lc-screen-radius: 18px;
}

.is-tablet .lc-device-frame__shell {
  background: linear-gradient(
    150deg,
    #4c5159 0%,
    #1d2025 36%,
    #121418 72%,
    #3d424a 100%
  );
  box-shadow:
    0 26px 60px rgb(15 23 42 / 26%),
    0 0 0 2px #60656e,
    inset 0 0 0 1px rgb(255 255 255 / 12%);
}

.lc-device-frame__camera {
  position: absolute;
  z-index: 2;
  display: block;
  width: 8px;
  height: 8px;
  pointer-events: none;
  background: #0b0d10;
  border-radius: 50%;
  box-shadow:
    inset 0 0 0 1px rgb(255 255 255 / 10%),
    0 0 0 1px rgb(0 0 0 / 35%);
}

.is-tablet.is-portrait .lc-device-frame__camera {
  top: 6px;
  left: 50%;
  transform: translateX(-50%);
}

.is-tablet.is-landscape .lc-device-frame__camera {
  top: 50%;
  left: 6px;
  transform: translateY(-50%);
}

.is-tablet.is-portrait .lc-device-frame__button {
  width: 3px;
}

.is-tablet.is-portrait .lc-device-frame__button--power {
  top: 9%;
  right: -4.5px;
  height: 50px;
  border-radius: 0 2px 2px 0;
}

.is-tablet.is-portrait .lc-device-frame__button--volume-up {
  top: 18%;
  left: -4.5px;
  height: 36px;
  border-radius: 2px 0 0 2px;
}

.is-tablet.is-portrait .lc-device-frame__button--volume-down {
  top: 24%;
  left: -4.5px;
  height: 36px;
  border-radius: 2px 0 0 2px;
}

.is-tablet.is-landscape .lc-device-frame__button {
  height: 3px;
}

.is-tablet.is-landscape .lc-device-frame__button--power {
  top: -4.5px;
  right: 9%;
  width: 50px;
  border-radius: 2px 2px 0 0;
}

.is-tablet.is-landscape .lc-device-frame__button--volume-up {
  bottom: -4.5px;
  left: 18%;
  width: 36px;
  border-radius: 0 0 2px 2px;
}

.is-tablet.is-landscape .lc-device-frame__button--volume-down {
  bottom: -4.5px;
  left: 24%;
  width: 36px;
  border-radius: 0 0 2px 2px;
}
</style>
