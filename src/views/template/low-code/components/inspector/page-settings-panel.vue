<template>
  <div class="grid gap-16">
    <section class="grid gap-10">
      <div class="text-12px text-muted font-600">应用信息与主题</div>
      <label class="lc-setting-row">
        <span>应用名称</span>
        <a-input
          :value="designer.app.value.name"
          @change="onAppInput('name', $event)"
        />
      </label>
      <label class="lc-setting-row">
        <span>应用版本</span>
        <a-input
          :value="designer.app.value.version"
          @change="onAppInput('version', $event)"
        />
      </label>
      <label class="lc-setting-row">
        <span>主题色</span>
        <span class="flex-y-center gap-6">
          <input
            class="size-32 shrink-0 cursor-pointer rounded-6 b-1-secondary bg-transparent p-0"
            type="color"
            :value="themeColor"
            @input="onThemeColorInput"
          />
          <a-input
            :value="designer.theme.value.primaryColor ?? ''"
            @change="onThemeColorInput"
          />
        </span>
      </label>
      <label class="lc-setting-row">
        <span>组件圆角</span>
        <a-input-number
          :value="designer.theme.value.borderRadius"
          :min="0"
          :max="24"
          class="w-full"
          @change="onBorderRadiusChange"
        />
      </label>
    </section>

    <section class="grid gap-10 border-0 b-t-1-secondary pt-12">
      <div class="text-12px text-muted font-600">当前页面</div>
      <label class="lc-setting-row">
        <span>页面名称</span>
        <a-input
          :value="designer.activePageMeta.value.name"
          @change="onPageInput('name', $event)"
        />
      </label>
      <label class="lc-setting-row">
        <span>页面路径</span>
        <a-input
          :value="designer.activePageMeta.value.path"
          @change="onPageInput('path', $event)"
        />
      </label>

      <div class="grid grid-cols-3 gap-6 pt-2">
        <div class="lc-stat-card">
          <span class="lc-stat-card__value">{{
            designer.activeDoc.value.size
          }}</span>
          <span class="lc-stat-card__label">组件节点</span>
        </div>
        <div class="lc-stat-card">
          <span class="lc-stat-card__value">{{
            designer.pagesMeta.value.length
          }}</span>
          <span class="lc-stat-card__label">页面数</span>
        </div>
        <div class="lc-stat-card">
          <span class="lc-stat-card__value">{{
            designer.queries.value.length
          }}</span>
          <span class="lc-stat-card__label">查询数</span>
        </div>
      </div>
    </section>

    <section class="grid gap-8 border-0 b-t-1-secondary pt-12">
      <div class="flex-between-center">
        <span class="text-12px text-muted font-600">页面管理</span>
        <a-button type="text" @click="addPageOpen = true">
          <template #icon><Icon name="i-lucide:plus" :size="14" /></template>
          新增
        </a-button>
      </div>

      <div class="grid gap-4">
        <div
          v-for="page in designer.pagesMeta.value"
          :key="page.id"
          class="lc-page-item"
          :class="{ 'is-active': page.id === designer.activePageId.value }"
        >
          <button
            class="min-w-0 flex-1 truncate border-0 bg-transparent p-0 text-left text-xs text-inherit cursor-pointer"
            type="button"
            @click="designer.setActivePage(page.id)"
          >
            <span class="font-500">{{ page.name }}</span>
            <span class="ml-4 text-11px text-muted">{{ page.path }}</span>
          </button>
          <button
            v-if="designer.pagesMeta.value.length > 1"
            class="toolbar-icon-button-sm"
            type="button"
            title="删除页面"
            @click="designer.removePage(page.id)"
          >
            <Icon name="i-lucide:trash-2" :size="12" />
          </button>
        </div>
      </div>
    </section>

    <a-modal
      v-model:open="addPageOpen"
      title="新增页面"
      :width="420"
      @ok="confirmAddPage"
    >
      <div class="grid gap-10 py-4">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">页面名称</span>
          <a-input v-model:value="newPageName" placeholder="例如：订单详情" />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">页面路径</span>
          <a-input v-model:value="newPagePath" placeholder="/orders/detail" />
        </label>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components/icon'
import { useDesignerContext } from '../../hooks'

const designer = useDesignerContext()
const addPageOpen = shallowRef(false)
const newPageName = shallowRef('')
const newPagePath = shallowRef('/page-2')

const themeColor = computed(() => {
  const color = designer.theme.value.primaryColor ?? ''
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#1677ff'
})

function onAppInput(key: 'name' | 'version', event: Event) {
  designer.updateApp({ [key]: (event.target as HTMLInputElement).value })
}

function onThemeColorInput(event: Event) {
  designer.updateTheme({
    primaryColor: (event.target as HTMLInputElement).value,
  })
}

function onBorderRadiusChange(value: number | string | null) {
  const num = Number(value)
  designer.updateTheme({
    borderRadius: value === null || !Number.isFinite(num) ? undefined : num,
  })
}

function onPageInput(key: 'name' | 'path', event: Event) {
  designer.updatePageMeta(designer.activePageId.value, {
    [key]: (event.target as HTMLInputElement).value,
  })
}

function confirmAddPage() {
  const name = newPageName.value.trim()
  const path = newPagePath.value.trim()
  if (!name || !path) return
  designer.addPage(name, path)
  addPageOpen.value = false
  newPageName.value = ''
  newPagePath.value = `/page-${designer.pagesMeta.value.length + 1}`
}
</script>

<style scoped lang="less">
.lc-setting-row {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;

  & > span:first-child {
    flex: none;
    width: 68px;
    font-size: 13px;
    color: rgb(var(--w-text-secondary));
  }

  & > :last-child {
    flex: 1;
    min-width: 0;
  }
}

.lc-stat-card {
  display: grid;
  gap: 2px;
  padding: 8px 6px;
  text-align: center;
  background: rgb(var(--w-bg-secondary));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 6px;

  &__value {
    font-size: 16px;
    font-weight: 600;
    color: rgb(var(--w-text-main));
  }

  &__label {
    font-size: 11px;
    color: rgb(var(--w-text-muted));
  }
}

.lc-page-item {
  display: flex;
  gap: 6px;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px;
  color: rgb(var(--w-text-regular));
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 6px;

  &.is-active {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 6%);
    border-color: rgb(var(--w-color-primary) / 35%);
  }
}
</style>
