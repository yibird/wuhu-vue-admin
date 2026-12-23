<template>
  <Teleport to="body">
    <div
      v-if="ghost"
      class="lc-floating-ghost"
      :class="{
        'is-forbidden': ghost.allowed === false,
        'is-valid': ghost.allowed === true,
      }"
      :style="ghostStyle"
      aria-hidden="true"
    >
      <span class="lc-floating-ghost__icon">
        <Icon :name="ghost.icon" :size="16" />
      </span>
      <div class="min-w-0 flex-1">
        <div class="flex-y-center gap-6">
          <span class="lc-floating-ghost__title">{{ ghost.title }}</span>
          <span v-if="ghost.count > 1" class="lc-floating-ghost__count">
            {{ ghost.count }}
          </span>
        </div>
        <div
          v-if="statusText"
          class="lc-floating-ghost__status"
          :class="{ 'is-error': ghost.allowed === false }"
        >
          <Icon
            :name="
              ghost.allowed === false
                ? 'i-lucide:ban'
                : 'i-lucide:corner-down-right'
            "
            :size="11"
          />
          <span class="truncate">{{ statusText }}</span>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CSSProperties } from 'vue'
import { Icon } from '@/components/icon'
import { floatingDragGhost } from '../../hooks/useCanvasInteraction'

const ghost = computed(() => floatingDragGhost.value)

const statusText = computed(() => {
  const current = ghost.value
  if (!current) return ''
  if (current.allowed === false) return current.reason || '不可放置'
  if (current.targetLabel) return `放入 ${current.targetLabel}`
  return current.source === 'palette' ? '拖入画布放置' : '移动至目标位置'
})

const ghostStyle = computed<CSSProperties>(() => {
  const current = ghost.value
  if (!current) return {}
  const x = Math.round(current.clientX - current.offsetX)
  const y = Math.round(current.clientY - current.offsetY)
  return {
    transform: `translate3d(${x}px, ${y}px, 0) scale(1.03)`,
  }
})
</script>

<style scoped lang="less">
.lc-floating-ghost {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 9999;
  display: flex;
  gap: 9px;
  align-items: center;
  min-width: 148px;
  max-width: 240px;
  padding: 9px 12px;
  pointer-events: none;
  user-select: none;
  background: rgb(var(--w-bg-container));
  border: 0;
  border-radius: 9px;
  box-shadow:
    0 0 24px rgb(15 23 42 / 14%),
    0 10px 28px rgb(15 23 42 / 16%),
    0 3px 10px rgb(15 23 42 / 10%);
  transform-origin: center center;
  will-change: transform;

  &.is-forbidden {
    box-shadow:
      0 0 24px rgb(15 23 42 / 16%),
      0 10px 28px rgb(15 23 42 / 18%),
      0 3px 10px rgb(15 23 42 / 10%);
  }
}

.lc-floating-ghost__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  color: #fff;
  background: rgb(var(--w-color-primary));
  border-radius: 7px;
  box-shadow: 0 2px 8px rgb(var(--w-color-primary) / 35%);
}

.lc-floating-ghost.is-forbidden .lc-floating-ghost__icon {
  background: rgb(var(--w-color-error));
  box-shadow: 0 2px 8px rgb(var(--w-color-error) / 35%);
}

.lc-floating-ghost__title {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: rgb(var(--w-text-main));
  white-space: nowrap;
}

.lc-floating-ghost__count {
  flex: none;
  padding: 0 6px;
  font-size: 10px;
  font-weight: 700;
  line-height: 16px;
  color: #fff;
  background: rgb(var(--w-color-primary));
  border-radius: 999px;
}

.lc-floating-ghost__status {
  display: flex;
  gap: 4px;
  align-items: center;
  margin-top: 2px;
  font-size: 11px;
  color: rgb(var(--w-color-primary));

  &.is-error {
    color: rgb(var(--w-color-error));
  }
}
</style>
