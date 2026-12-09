<template>
  <a-modal
    :open="open"
    title="多环境发布历史与回滚"
    :width="820"
    :footer="null"
    :destroy-on-hidden="true"
    @cancel="emits('close')"
  >
    <div class="grid gap-16 py-4">
      <!-- STG / PRE / PRD 三环境当前状态概览 -->
      <section class="grid grid-cols-3 gap-10">
        <div
          v-for="card in envCards"
          :key="card.env"
          class="rounded-8 b-1-secondary bg-container p-10"
        >
          <div class="flex-between-center">
            <span
              class="rounded-4 px-6 py-1 text-11px font-700"
              :class="card.badgeClass"
            >
              {{ card.short }} · {{ card.label }}
            </span>
            <span class="text-11px font-mono text-main font-600">
              {{ card.active ? `v${card.active.version}` : '未发布' }}
            </span>
          </div>
          <div class="mt-8 flex items-center gap-6">
            <a-button
              size="small"
              class="flex-1"
              :disabled="!card.active"
              @click="copyEnvLink(card.env)"
            >
              复制地址
            </a-button>
            <a-button
              size="small"
              type="primary"
              class="flex-1"
              :disabled="!card.active"
              @click="openEnvLink(card.env)"
            >
              访问环境
            </a-button>
          </div>
        </div>
      </section>

      <!-- 快照列表与环境筛选 -->
      <section class="grid gap-8">
        <div class="flex-between-center">
          <a-segmented
            :value="envFilter"
            :options="[
              { label: `全部 (${versions.length})`, value: 'all' },
              { label: 'STG 测试', value: 'stg' },
              { label: 'PRE 预发', value: 'pre' },
              { label: 'PRD 生产', value: 'prd' },
            ]"
            @change="envFilter = String($event) as 'all' | PublishEnv"
          />
          <span class="text-11px text-muted">
            支持一键回滚或跨环境晋级（STG → PRE → PRD）
          </span>
        </div>

        <div
          v-if="filteredVersions.length"
          class="grid max-h-380px gap-8 overflow-auto pr-2"
        >
          <div
            v-for="item in filteredVersions"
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
                <span
                  class="rounded-4 px-5 py-1 text-10px font-700"
                  :class="envBadgeClass(item.env)"
                >
                  {{ PUBLISH_ENV_META[item.env].short }}
                </span>
                <span class="text-13px text-main font-600 font-mono">
                  v{{ item.version }}
                </span>
                <span
                  v-if="item.current"
                  class="rounded-4 bg-primary/10 px-5 py-1 text-10px text-primary font-500"
                >
                  当前生效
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
              <a-button size="small" @click="loadVersion(item)">
                载入设计器
              </a-button>
              <a-button
                v-if="!item.current"
                size="small"
                type="primary"
                @click="setCurrent(item)"
              >
                回滚为此版
              </a-button>
              <a-button
                v-if="nextEnvOf(item.env)"
                size="small"
                @click="promote(item, nextEnvOf(item.env)!)"
              >
                晋级 {{ PUBLISH_ENV_META[nextEnvOf(item.env)!].short }}
              </a-button>
              <a-button size="small" @click="preview(item)">访问</a-button>
              <a-dropdown
                :menu="{
                  items: moreItems(item),
                  onClick: (info: { key: string | number }) =>
                    onMore(item, info.key),
                }"
                :trigger="['click']"
                placement="bottomRight"
              >
                <a-button size="small">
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
          当前环境下暂无发布记录，点击顶部「发布」按钮创建版本快照
        </div>
      </section>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { Modal, message } from 'antdv-next'
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components/icon'

import { PUBLISH_ENV_META } from '../core'
import type { PublishEnv } from '../core'
import { useDesignerContext } from '../hooks'
import type { PublishedVersion } from '../hooks'

defineProps<{ open: boolean }>()
const emits = defineEmits<{ close: [] }>()

const designer = useDesignerContext()
const envFilter = shallowRef<'all' | PublishEnv>('all')

const versions = computed(() => designer.versions.value)

const filteredVersions = computed(() =>
  envFilter.value === 'all'
    ? versions.value
    : versions.value.filter((item) => item.env === envFilter.value)
)

const envCards = computed(() =>
  (['stg', 'pre', 'prd'] as PublishEnv[]).map((env) => ({
    env,
    short: PUBLISH_ENV_META[env].short,
    label: PUBLISH_ENV_META[env].label,
    badgeClass: envBadgeClass(env),
    active: designer.envActiveVersions.value[env],
  }))
)

function envBadgeClass(env: PublishEnv): string {
  if (env === 'stg') return 'bg-primary/10 text-primary'
  if (env === 'pre') return 'bg-warning/12 text-warning'
  return 'bg-success/12 text-success'
}

function nextEnvOf(env: PublishEnv): PublishEnv | undefined {
  if (env === 'stg') return 'pre'
  if (env === 'pre') return 'prd'
  return undefined
}

function envLink(env: PublishEnv, version?: string) {
  const params = new URLSearchParams({
    app: designer.app.value.id,
    env,
  })
  if (version) params.set('version', version)
  return `${window.location.origin}/template/low-code/runtime?${params.toString()}`
}

function formatTime(time: number) {
  return new Date(time).toLocaleString()
}

function moreItems(item: PublishedVersion) {
  return [
    { key: 'copy-link', label: '复制此版本链接' },
    { key: 'download', label: '导出 Schema JSON' },
    { type: 'divider' as const },
    { key: 'delete', label: '删除快照', danger: true },
  ].filter((entry) => entry.key !== 'delete' || !item.current)
}

function onMore(item: PublishedVersion, key: string | number) {
  if (key === 'copy-link') copyVersionLink(item)
  else if (key === 'download') downloadVersion(item)
  else if (key === 'delete') confirmDelete(item)
}

async function copyEnvLink(env: PublishEnv) {
  await navigator.clipboard.writeText(envLink(env))
  message.success(`${PUBLISH_ENV_META[env].short} 环境链接已复制`)
}

function openEnvLink(env: PublishEnv) {
  window.open(envLink(env), '_blank')
}

async function copyVersionLink(item: PublishedVersion) {
  await navigator.clipboard.writeText(envLink(item.env, item.version))
  message.success(`v${item.version} 链接已复制`)
}

function preview(item: PublishedVersion) {
  window.open(envLink(item.env, item.version), '_blank')
}

function loadVersion(item: PublishedVersion) {
  designer.restoreVersion(item.snapshotSchema)
  message.success(
    `已将 ${PUBLISH_ENV_META[item.env].short} v${item.version} 载入设计器`
  )
  emits('close')
}

function setCurrent(item: PublishedVersion) {
  designer.setCurrentVersion(item.id)
  message.success(
    `已将 ${PUBLISH_ENV_META[item.env].short} 环境回滚至 v${item.version}`
  )
}

function promote(item: PublishedVersion, targetEnv: PublishEnv) {
  const promoted = designer.promoteVersion(item.id, targetEnv)
  if (promoted) {
    message.success(
      `已将 v${item.version} 晋级发布至 ${PUBLISH_ENV_META[targetEnv].short}`
    )
  }
}

function downloadVersion(item: PublishedVersion) {
  const blob = new Blob([JSON.stringify(item.snapshotSchema, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${designer.app.value.id}-${item.env}-${item.version}.schema.json`
  link.click()
  URL.revokeObjectURL(url)
}

function confirmDelete(item: PublishedVersion) {
  Modal.confirm({
    title: `删除 ${PUBLISH_ENV_META[item.env].short} v${item.version}？`,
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
