<template>
  <a-modal
    :open="open"
    title="多环境发布应用"
    :width="580"
    :footer="null"
    :destroy-on-hidden="true"
    @cancel="emits('close')"
  >
    <div class="grid gap-14 py-4">
      <!-- Marsview STG / PRE / PRD 三环境选择 -->
      <section class="grid gap-6">
        <div class="text-xs text-main font-600">目标发布环境</div>
        <div class="grid grid-cols-3 gap-8">
          <button
            v-for="item in envChoices"
            :key="item.value"
            type="button"
            class="lc-env-card"
            :class="{ 'is-active': env === item.value }"
            @click="env = item.value"
          >
            <div class="flex-between-center">
              <span class="text-12px font-700" :class="item.toneClass">
                {{ item.short }}
              </span>
              <span class="text-10px text-muted">
                {{ item.activeVersion ? `v${item.activeVersion}` : '未发布' }}
              </span>
            </div>
            <div class="mt-4 text-left text-12px text-main font-600">
              {{ item.label }}
            </div>
            <div class="mt-2 text-left text-10px text-muted leading-snug">
              {{ item.description }}
            </div>
          </button>
        </div>
      </section>

      <section class="grid gap-6">
        <div class="text-xs text-main font-600">版本号</div>
        <div class="flex-y-center gap-6">
          <a-input v-model:value="version" placeholder="1.0.0" />
          <a-button @click="bump('patch')">补丁 +1</a-button>
          <a-button @click="bump('minor')">小版本 +1</a-button>
          <a-button @click="bump('major')">大版本 +1</a-button>
        </div>
      </section>

      <label class="grid gap-6">
        <span class="text-xs text-main font-600">发布变更说明</span>
        <a-textarea
          v-model:value="note"
          :rows="3"
          placeholder="记录本次版本变更内容、关联需求或注意事项（可选）"
        />
      </label>

      <div class="flex-between-center">
        <span class="inline-flex-y-center gap-6 text-xs text-secondary">
          发布后立即激活为 {{ PUBLISH_ENV_META[env].short }} 当前生效版本
          <a-tooltip title="访问对应环境运行时链接时自动加载该生效快照">
            <Icon name="i-lucide:help-circle" :size="12" class="text-muted" />
          </a-tooltip>
        </span>
        <a-switch v-model:checked="setCurrent" />
      </div>

      <div
        v-if="published"
        class="grid gap-8 rounded-8 b-1-success/35 bg-success/5 p-10"
      >
        <div class="inline-flex-y-center gap-6 text-xs text-success font-600">
          <Icon name="i-lucide:circle-check" :size="15" />
          已发布 {{ PUBLISH_ENV_META[published.env].short }} · v{{
            published.version
          }}（含事件流与远程物料快照）
        </div>
        <div class="flex-y-center gap-6">
          <a-input :value="link" readonly />
          <a-button @click="copyLink">复制链接</a-button>
          <a-button type="primary" @click="openLink">打开运行</a-button>
        </div>
      </div>

      <div v-else class="flex justify-end gap-8">
        <a-button @click="emits('close')">取消</a-button>
        <a-button type="primary" @click="submit">
          <template #icon><Icon name="i-lucide:rocket" :size="13" /></template>
          发布到 {{ PUBLISH_ENV_META[env].short }}
        </a-button>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import { computed, shallowRef, watch } from 'vue'
import { Icon } from '@/components/icon'

import { PUBLISH_ENV_META } from '../core'
import type { PublishEnv } from '../core'
import { useDesignerContext } from '../hooks'
import type { PublishedVersion } from '../hooks'

const props = defineProps<{ open: boolean }>()
const emits = defineEmits<{ close: [] }>()

const designer = useDesignerContext()
const env = shallowRef<PublishEnv>('stg')
const version = shallowRef('1.0.1')
const note = shallowRef('')
const setCurrent = shallowRef(true)
const published = shallowRef<PublishedVersion | undefined>(undefined)

const envChoices = computed(() =>
  (['stg', 'pre', 'prd'] as PublishEnv[]).map((key) => ({
    value: key,
    short: PUBLISH_ENV_META[key].short,
    label: PUBLISH_ENV_META[key].label,
    description: PUBLISH_ENV_META[key].description,
    toneClass:
      key === 'stg'
        ? 'text-primary'
        : key === 'pre'
          ? 'text-warning'
          : 'text-success',
    activeVersion: designer.envActiveVersions.value[key]?.version,
  }))
)

const link = computed(() => {
  const targetEnv = published.value?.env ?? env.value
  const params = new URLSearchParams({
    app: designer.app.value.id,
    env: targetEnv,
    version: published.value?.version ?? version.value,
  })
  return `${window.location.origin}/template/low-code/runtime?${params.toString()}`
})

function parseVersion(value: string) {
  const parts = value.split('.').map((part) => Number(part) || 0)
  while (parts.length < 3) parts.push(0)
  return parts
}

function bump(type: 'major' | 'minor' | 'patch') {
  const current = published.value?.version ?? version.value
  const parts = parseVersion(current)
  if (type === 'major') {
    parts[0] += 1
    parts[1] = 0
    parts[2] = 0
  } else if (type === 'minor') {
    parts[1] += 1
    parts[2] = 0
  } else {
    parts[2] += 1
  }
  version.value = parts.join('.')
}

watch(
  () => props.open,
  (open) => {
    if (!open) return
    published.value = undefined
    note.value = ''
    setCurrent.value = true
    const base =
      designer.versions.value[0]?.version ?? designer.app.value.version
    version.value = base
    bump('patch')
  }
)

function submit() {
  const next = version.value.trim()
  if (!next) {
    message.warning('请填写版本号')
    return
  }
  published.value = designer.publish({
    version: next,
    env: env.value,
    note: note.value,
    setCurrent: setCurrent.value,
  })
  message.success(`已发布至 ${PUBLISH_ENV_META[env.value].short} v${next}`)
}

async function copyLink() {
  await navigator.clipboard.writeText(link.value)
  message.success('运行时链接已复制')
}

function openLink() {
  window.open(link.value, '_blank')
}
</script>

<style scoped lang="less">
.lc-env-card {
  padding: 10px;
  cursor: pointer;
  background: rgb(var(--w-bg-container));
  border: 1.5px solid rgb(var(--w-border-secondary));
  border-radius: 8px;
  transition: all 140ms ease;

  &:hover {
    border-color: rgb(var(--w-color-primary) / 45%);
  }

  &.is-active {
    background: rgb(var(--w-color-primary) / 5%);
    border-color: rgb(var(--w-color-primary));
    box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 14%);
  }
}
</style>
