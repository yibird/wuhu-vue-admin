<template>
  <header
    class="flex-y-center shrink-0 gap-10 border-0 b-b-1-secondary bg-container px-12 py-8"
  >
    <!-- 品牌与应用信息 -->
    <div class="flex-y-center min-w-0 gap-8">
      <span
        class="size-28 flex-center shrink-0 rounded-7 bg-primary text-white"
      >
        <Icon name="i-lucide:blocks" :size="15" />
      </span>
      <div class="min-w-0">
        <div class="flex-y-center gap-6">
          <span class="truncate text-13px text-main font-600">
            {{ designer.app.value.name }}
          </span>
          <span
            class="rounded-4 bg-primary/8 px-5 py-1 text-10px text-primary font-500"
          >
            v{{ designer.app.value.version }}
          </span>
        </div>
      </div>

      <span class="mx-2 h-16px w-1px bg-border-secondary" />

      <a-select
        :value="designer.activePageId.value"
        class="w-146px"
        :options="pageOptions"
        @change="designer.setActivePage(String($event))"
      />

      <!-- Marsview 三环境发布状态指示 -->
      <div class="hidden items-center gap-4 xl:flex">
        <a-tooltip
          v-for="env in envStatuses"
          :key="env.key"
          :title="
            env.version
              ? `${env.label} 当前运行 v${env.version}，点击管理多环境版本`
              : `${env.label} 尚未发布，点击管理`
          "
        >
          <button
            class="lc-env-pill"
            :class="[`is-${env.key}`, { 'is-live': Boolean(env.version) }]"
            type="button"
            @click="emits('open-versions')"
          >
            <span class="lc-env-pill__dot" />
            <span>{{ env.short }}</span>
            <span v-if="env.version" class="font-mono">v{{ env.version }}</span>
          </button>
        </a-tooltip>
      </div>
    </div>

    <!-- 中间：撤销 / 重做 / 核心抽屉入口 -->
    <div class="mx-auto flex-y-center gap-4">
      <a-tooltip :title="undoTip">
        <button
          class="lc-header-btn"
          type="button"
          :disabled="!designer.canUndo.value"
          @click="designer.undo()"
        >
          <Icon name="i-lucide:undo-2" :size="15" />
        </button>
      </a-tooltip>
      <a-tooltip :title="redoTip">
        <button
          class="lc-header-btn"
          type="button"
          :disabled="!designer.canRedo.value"
          @click="designer.redo()"
        >
          <Icon name="i-lucide:redo-2" :size="15" />
        </button>
      </a-tooltip>

      <span class="mx-4 h-16px w-1px bg-border-secondary" />

      <a-tooltip title="变量 / 数据源 / 查询 / 动作 / 工作流 / 权限">
        <button
          class="lc-header-pill"
          type="button"
          @click="emits('open-data')"
        >
          <Icon name="i-lucide:database" :size="14" />
          <span>数据与逻辑</span>
        </button>
      </a-tooltip>

      <a-tooltip title="在线注册远程物料、在线代码物料与加载诊断">
        <button
          class="lc-header-pill"
          type="button"
          @click="emits('open-materials')"
        >
          <Icon name="i-lucide:package-plus" :size="14" />
          <span>物料中心</span>
          <span v-if="remoteCount" class="lc-header-pill__badge">
            {{ remoteCount }}
          </span>
        </button>
      </a-tooltip>

      <a-tooltip title="查看与编辑完整 Schema v3 JSON">
        <button
          class="lc-header-pill"
          type="button"
          @click="emits('open-source')"
        >
          <Icon name="i-lucide:code-xml" :size="14" />
          <span>Schema</span>
        </button>
      </a-tooltip>

      <a-tooltip title="使用自然语言生成低代码 Schema">
        <button
          class="lc-header-pill is-ai"
          type="button"
          @click="emits('open-ai')"
        >
          <Icon name="i-lucide:sparkles" :size="14" />
          <span>AI 生成</span>
        </button>
      </a-tooltip>
    </div>

    <!-- 右侧：保存 / 版本 / 预览 / 分享 / 发布 -->
    <div class="flex-y-center gap-6">
      <a-tooltip :title="saveTip">
        <button class="lc-header-btn" type="button" @click="saveDraft">
          <Icon name="i-lucide:save" :size="15" />
          <span v-if="designer.dirty.value" class="lc-header-btn__dot" />
        </button>
      </a-tooltip>

      <a-tooltip title="版本历史与回滚">
        <button
          class="lc-header-btn"
          type="button"
          @click="emits('open-versions')"
        >
          <Icon name="i-lucide:history" :size="15" />
        </button>
      </a-tooltip>

      <a-tooltip title="重置为默认示例">
        <button class="lc-header-btn" type="button" @click="confirmReset">
          <Icon name="i-lucide:rotate-ccw" :size="14" />
        </button>
      </a-tooltip>

      <span class="mx-2 h-16px w-1px bg-border-secondary" />

      <a-button @click="emits('open-preview')">
        <template #icon>
          <Icon name="i-lucide:play" :size="14" />
        </template>
        预览
      </a-button>

      <a-button @click="share">
        <template #icon>
          <Icon name="i-lucide:share-2" :size="14" />
        </template>
        分享
      </a-button>

      <a-button type="primary" @click="emits('open-publish')">
        <template #icon>
          <Icon name="i-lucide:rocket" :size="14" />
        </template>
        发布
      </a-button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { Modal, message } from 'antdv-next'
import { computed } from 'vue'
import { Icon } from '@/components/icon'

import { PUBLISH_ENV_META, componentRegistry, registryVersion } from '../core'
import type { PublishEnv } from '../core'
import { useDesignerContext } from '../hooks'

const emits = defineEmits<{
  'open-ai': []
  'open-data': []
  'open-materials': []
  'open-source': []
  'open-preview': []
  'open-versions': []
  'open-publish': []
}>()

const designer = useDesignerContext()

const pageOptions = computed(() =>
  designer.pagesMeta.value.map((page) => ({
    label: `${page.name} (${page.path})`,
    value: page.id,
  }))
)

const ENV_ORDER: PublishEnv[] = ['stg', 'pre', 'prd']

const envStatuses = computed(() =>
  ENV_ORDER.map((key) => ({
    key,
    label: PUBLISH_ENV_META[key].label,
    short: PUBLISH_ENV_META[key].short,
    version: designer.envActiveVersions.value[key]?.version,
  }))
)

const remoteCount = computed(() => {
  registryVersion.value
  return componentRegistry.listRemoteMaterials().length
})

const undoTip = computed(() => {
  const label = designer.history.lastUndoLabel
  return label ? `撤销：${label} (Ctrl+Z)` : '暂无可撤销操作'
})

const redoTip = computed(() => {
  const label = designer.history.lastRedoLabel
  return label ? `重做：${label} (Ctrl+Shift+Z)` : '暂无可重做操作'
})

const saveTip = computed(() => {
  if (designer.dirty.value) return '有未保存更改，点击保存草稿 (Ctrl+S)'
  if (designer.lastSavedAt.value) {
    return `已自动保存 ${new Date(designer.lastSavedAt.value).toLocaleTimeString()}`
  }
  return '保存草稿 (Ctrl+S)'
})

function saveDraft() {
  if (designer.saveDraftNow()) {
    message.success('已保存到本地草稿')
  } else {
    message.error('保存失败，请检查浏览器存储空间')
  }
}

function confirmReset() {
  Modal.confirm({
    title: '重置为默认示例应用？',
    content: '当前未发布的草稿修改将被清空，已发布的版本历史保留不受影响。',
    okText: '确认重置',
    okType: 'danger',
    cancelText: '取消',
    onOk: () => {
      designer.resetApplication()
      message.success('已恢复默认示例')
    },
  })
}

async function share() {
  if (!designer.currentVersion.value) {
    message.warning('尚未发布版本，请先发布后再分享')
    emits('open-publish')
    return
  }
  const params = new URLSearchParams({ app: designer.app.value.id })
  const link = `${window.location.origin}/template/low-code/runtime?${params.toString()}`
  await navigator.clipboard.writeText(link)
  message.success('运行时访问链接已复制')
}
</script>

<style scoped lang="less">
.lc-header-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover:not(:disabled) {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 8%);
  }

  &:disabled {
    color: rgb(var(--w-text-disabled));
    cursor: not-allowed;
  }
}

.lc-header-btn__dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 6px;
  height: 6px;
  background: rgb(var(--w-color-warning));
  border: 1px solid rgb(var(--w-bg-container));
  border-radius: 50%;
}

.lc-header-pill {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  height: 32px;
  padding: 0 10px;
  font-size: 13px;
  font-weight: 500;
  color: rgb(var(--w-text-regular));
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    color 140ms ease;

  &:hover {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-bg-hover));
  }

  &.is-ai {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 8%);
    border-color: rgb(var(--w-color-primary) / 22%);

    &:hover {
      background: rgb(var(--w-color-primary) / 14%);
    }
  }
}

.lc-header-pill__badge {
  padding: 0 5px;
  font-size: 10px;
  line-height: 15px;
  color: rgb(var(--w-color-primary));
  background: rgb(var(--w-color-primary) / 12%);
  border-radius: 999px;
}

.lc-env-pill {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  height: 22px;
  padding: 0 7px;
  font-size: 10px;
  font-weight: 600;
  color: rgb(var(--w-text-muted));
  cursor: pointer;
  background: rgb(var(--w-bg-secondary));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 999px;
  transition: all 140ms ease;

  &:hover {
    border-color: rgb(var(--w-color-primary) / 45%);
  }

  &.is-live.is-stg {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 10%);
    border-color: rgb(var(--w-color-primary) / 28%);
  }

  &.is-live.is-pre {
    color: rgb(var(--w-color-warning));
    background: rgb(var(--w-color-warning) / 10%);
    border-color: rgb(var(--w-color-warning) / 28%);
  }

  &.is-live.is-prd {
    color: rgb(var(--w-color-success));
    background: rgb(var(--w-color-success) / 10%);
    border-color: rgb(var(--w-color-success) / 28%);
  }
}

.lc-env-pill__dot {
  width: 5px;
  height: 5px;
  background: currentcolor;
  border-radius: 50%;
}
</style>
