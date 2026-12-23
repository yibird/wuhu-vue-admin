<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden bg-page">
    <template v-if="schema && runtime">
      <header
        class="flex-y-center gap-10 border-0 b-b-1-secondary bg-container px-16 py-10"
      >
        <span class="size-28 flex-center rounded-7 bg-primary text-white">
          <Icon name="i-lucide:blocks" :size="15" />
        </span>
        <div class="min-w-0">
          <div class="flex-y-center gap-6 text-sm text-main font-600">
            <span>{{ schema.app.name }}</span>
            <span
              class="rounded-4 px-6 py-1 text-10px font-700"
              :class="envBadgeClass"
            >
              {{ PUBLISH_ENV_META[publishedEnv].short }}
            </span>
          </div>
          <div class="text-11px text-muted">
            v{{ schema.app.version }} ·
            {{ PUBLISH_ENV_META[publishedEnv].label }} · Schema v{{
              schema.version
            }}
          </div>
        </div>

        <div class="mx-auto flex-y-center gap-6">
          <button
            v-for="page in accessiblePages"
            :key="page.id"
            class="lc-runtime-nav"
            :class="{ 'is-active': page.id === activePageId }"
            type="button"
            @click="switchPage(page.id)"
          >
            {{ page.name }}
          </button>
        </div>

        <a-button @click="refresh">
          <template #icon>
            <Icon name="i-lucide:refresh-cw" :size="13" />
          </template>
          刷新数据
        </a-button>
      </header>

      <div class="min-h-0 flex-1 overflow-auto p-16">
        <div
          v-if="!runtime.canAccessPage(activePageId)"
          class="mx-auto mt-80px flex max-w-520px flex-col items-center gap-10 rounded-10 b-1-secondary bg-container p-40"
        >
          <Icon name="i-lucide:shield-x" :size="32" class="text-error" />
          <div class="text-sm text-main font-600">当前角色无权访问该页面</div>
        </div>

        <a-config-provider v-else :theme="antdTheme">
          <div
            class="mx-auto w-full overflow-hidden rounded-8 b-1-secondary bg-container shadow-card"
            :style="{ maxWidth: '1440px' }"
          >
            <SchemaRenderer
              :runtime="runtime"
              :components="activePage?.components ?? []"
            />
          </div>
        </a-config-provider>
      </div>
    </template>

    <div v-else class="flex-center h-full flex-col gap-12 bg-container">
      <Icon name="i-lucide:file-question" :size="36" class="text-muted" />
      <div class="text-sm text-main font-600">未找到已发布的应用快照</div>
      <div class="max-w-420px text-center text-xs text-secondary">
        运行时页面会加载当前浏览器中发布的对应环境（STG / PRE / PRD）Schema
        快照与远程物料清单。请先在设计器中点击「发布」。
      </div>
      <a-button type="primary" @click="goDesigner">返回设计器</a-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@/components/icon'
import { SchemaRenderer } from '../components'

import {
  loadPublished,
  PUBLISH_ENV_META,
  createRuntime,
  restoreSchemaMaterials,
  setupLowCodePlatform,
} from '../core'
import type {
  DeviceKind,
  ApplicationSchema,
  PageSchema,
  PublishEnv,
} from '../core'
import { setupWidgets } from '../config'
import { usePageCustomCss } from '../hooks/usePageCustomCss'

setupWidgets()
setupLowCodePlatform()

const route = useRoute()
const router = useRouter()

const rawEnv = route.query.env ? String(route.query.env) : undefined
const queryEnv: PublishEnv | undefined =
  rawEnv === 'stg' || rawEnv === 'pre' || rawEnv === 'prd' ? rawEnv : undefined

const published = loadPublished(
  String(route.query.app ?? 'low-code-demo'),
  route.query.version ? String(route.query.version) : undefined,
  queryEnv
)

if (published?.schema.materials) {
  restoreSchemaMaterials(published.schema.materials)
}

const publishedEnv = published?.env ?? queryEnv ?? 'prd'
const schema = shallowRef<ApplicationSchema | undefined>(published?.schema)
const activePageId = shallowRef(schema.value?.pages[0]?.id ?? '')
const viewportWidth = shallowRef(window.innerWidth)

const envBadgeClass = computed(() => {
  if (publishedEnv === 'stg') return 'bg-primary/10 text-primary'
  if (publishedEnv === 'pre') return 'bg-warning/12 text-warning'
  return 'bg-success/12 text-success'
})

const device = computed<DeviceKind>(() =>
  viewportWidth.value < 768
    ? 'mobile'
    : viewportWidth.value < 1280
      ? 'tablet'
      : 'pc'
)

const activePage = computed<PageSchema | undefined>(() =>
  schema.value?.pages.find((page) => page.id === activePageId.value)
)

usePageCustomCss(() => activePage.value?.customCss, 'runtime')

async function switchPage(pageId: string) {
  activePageId.value = pageId
  runtime?.resetNodeOverrides()
  await nextTick()
  await runtime?.runPageOnLoad()
}

const runtime = schema.value
  ? createRuntime({
      schema: schema.value,
      page: activePage,
      device,
      routeParams: Object.fromEntries(
        Object.entries(route.query).map(([key, value]) => [
          key,
          String(value ?? ''),
        ])
      ),
      onSwitchPage: (pageId) => {
        switchPage(pageId)
      },
      navigate: (path, query) => {
        router.push({
          path,
          query: query as Record<string, string>,
        })
      },
    })
  : undefined

const accessiblePages = computed(
  () =>
    schema.value?.pages.filter((page) => runtime?.canAccessPage(page.id)) ?? []
)

const antdTheme = computed(() => {
  const color = schema.value?.theme?.primaryColor
  const radius = schema.value?.theme?.borderRadius
  return {
    token: {
      ...(color && /^#[0-9a-fA-F]{6}$/.test(color)
        ? { colorPrimary: color }
        : {}),
      ...(typeof radius === 'number' ? { borderRadius: radius } : {}),
    },
  }
})

async function refresh() {
  runtime?.resetNodeOverrides()
  await runtime?.refreshAutoQueries()
  await runtime?.runPageOnLoad()
}

function goDesigner() {
  router.push('/template/low-code')
}

function onResize() {
  viewportWidth.value = window.innerWidth
}

onMounted(async () => {
  window.addEventListener('resize', onResize)
  await runtime?.refreshAutoQueries()
  await runtime?.runPageOnLoad()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  runtime?.dispose()
})
</script>

<style scoped lang="less">
.lc-runtime-nav {
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 500;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;

  &:hover {
    color: rgb(var(--w-color-primary));
  }

  &.is-active {
    color: rgb(var(--w-color-primary));
    background: rgb(var(--w-color-primary) / 8%);
  }
}
</style>
