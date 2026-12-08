<template>
  <a-modal
    :open="open"
    title="版本历史"
    :width="740"
    :footer="null"
    :destroy-on-hidden="true"
    @cancel="emits('close')"
  >
    <div class="grid gap-16 py-4">
      <section class="grid gap-6">
        <div class="flex-between-center">
          <span class="text-xs text-main font-600">线上运行时访问地址</span>
          <span v-if="currentVersion" class="text-xs text-success">
            当前线上 v{{ currentVersion.version }}
          </span>
          <span v-else class="text-xs text-warning">尚未发布版本</span>
        </div>
        <div class="flex-y-center gap-6">
          <a-input :value="runtimeLink" readonly />
          <a-button @click="copyLink">复制</a-button>
          <a-button @click="openLink">打开</a-button>
        </div>
      </section>

      <section class="grid gap-8">
        <div class="flex-between-center">
          <span class="text-xs text-main font-600">发布快照列表</span>
          <span class="text-11px text-muted">
            共 {{ versions.length }} 个版本（最多保留 30 个）
          </span>
        </div>

        <div
          v-if="versions.length"
          class="grid max-h-400px gap-8 overflow-auto pr-2"
        >
          <div
            v-for="item in versions"
            :key="item.id"
            class="flex-between-center gap-10 rounded-8 border-1 border-solid p-10"
            :class="
              item.current
                ? 'border-primary/40 bg-primary/4'
                : 'border-secondary bg-container'
            "
          >
            <div class="min-w-0">
              <div class="flex-y-center gap-8">
                <span class="text-13px text-main font-600">
                  v{{ item.version }}
                </span>
                <span
                  v-if="item.current"
                  class="rounded-4 bg-primary/10 px-5 py-1 text-10px text-primary"
                >
                  当前线上
                </span>
                <span class="text-11px text-muted">
                  {{ formatTime(item.time) }}
                </span>
              </div>
              <div v-if="item.note" class="mt-3 text-xs text-secondary">
                {{ item.note }}
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-6">
              <a-button @click="loadVersion(item)"> 载入设计器 </a-button>
              <a-button
                v-if="!item.current"
                type="primary"
                @click="setCurrent(item)"
              >
                设为线上
              </a-button>
              <a-button @click="preview(item)">访问</a-button>
              <a-dropdown
                :menu="{
                  items: moreItems(item),
                  onClick: (info: { key: string | number }) =>
                    onMore(item, info.key),
                }"
                :trigger="['click']"
                placement="bottomRight"
              >
                <a-button>
                  <Icon name="i-lucide:ellipsis" :size="14" />
                </a-button>
              </a-dropdown>
            </div>
          </div>
        </div>

        <div
          v-else
          class="rounded-8 bg-secondary p-24 text-center text-xs text-muted"
        >
          还没有发布记录，点击顶部「发布」按钮创建第一个版本快照
        </div>
      </section>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { Modal, message } from 'antdv-next'
import { computed } from 'vue'
import { Icon } from '@/components/icon'
import { useDesignerContext } from '../hooks'
import type { PublishedVersion } from '../hooks'

defineProps<{ open: boolean }>()
const emits = defineEmits<{ close: [] }>()

const designer = useDesignerContext()
const versions = computed(() => designer.versions.value)
const currentVersion = computed(() => designer.currentVersion.value)

const runtimeLink = computed(() => {
  const params = new URLSearchParams({ app: designer.app.value.id })
  return `${window.location.origin}/template/low-code/runtime?${params.toString()}`
})

function versionLink(version: string) {
  const params = new URLSearchParams({
    app: designer.app.value.id,
    version,
  })
  return `${window.location.origin}/template/low-code/runtime?${params.toString()}`
}

function formatTime(time: number) {
  return new Date(time).toLocaleString()
}

function moreItems(item: PublishedVersion) {
  return [
    { key: 'copy-link', label: '复制此版本链接' },
    { key: 'download', label: '导出 Schema' },
    { type: 'divider' as const },
    { key: 'delete', label: '删除版本', danger: true },
  ].filter((entry) => entry.key !== 'delete' || !item.current)
}

function onMore(item: PublishedVersion, key: string | number) {
  if (key === 'copy-link') copyVersionLink(item)
  else if (key === 'download') downloadVersion(item)
  else if (key === 'delete') confirmDelete(item)
}

async function copyLink() {
  await navigator.clipboard.writeText(runtimeLink.value)
  message.success('运行时链接已复制')
}

async function copyVersionLink(item: PublishedVersion) {
  await navigator.clipboard.writeText(versionLink(item.version))
  message.success(`v${item.version} 链接已复制`)
}

function openLink() {
  window.open(runtimeLink.value, '_blank')
}

function preview(item: PublishedVersion) {
  window.open(versionLink(item.version), '_blank')
}

function loadVersion(item: PublishedVersion) {
  designer.restoreVersion(item.snapshotSchema)
  message.success(`已将 v${item.version} 载入设计器`)
  emits('close')
}

function setCurrent(item: PublishedVersion) {
  designer.setCurrentVersion(item.id)
  message.success(`已切换线上版本为 v${item.version}`)
}

function downloadVersion(item: PublishedVersion) {
  const blob = new Blob([JSON.stringify(item.snapshotSchema, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${designer.app.value.id}-${item.version}.schema.json`
  link.click()
  URL.revokeObjectURL(url)
}

function confirmDelete(item: PublishedVersion) {
  Modal.confirm({
    title: `删除版本 v${item.version}？`,
    content: '删除后不可恢复。',
    okText: '删除',
    okType: 'danger',
    cancelText: '取消',
    onOk: () => {
      designer.deleteVersion(item.id)
      message.success(`已删除 v${item.version}`)
    },
  })
}
</script>
