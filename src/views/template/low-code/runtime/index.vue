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
          <div class="text-sm text-main font-600">
            {{ schema.app.name }}
          </div>
          <div class="text-11px text-muted">
            v{{ schema.app.version }} · Schema v{{ schema.version }} Runtime
          </div>
        </div>

        <div class="mx-auto flex-y-center gap-6">
          <button
            v-for="page in accessiblePages"
            :key="page.id"
            class="lc-runtime-nav"
            :class="{ 'is-active': page.id === activePageId }"
            type="button"
            @click="activePageId = page.id"
          >
            {{ page.name }}
          </button>
        </div>

        <a-button @click="refresh">
          <template #icon
            ><Icon name="i-lucide:refresh-cw" :size="13"
          /></template>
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
        运行时页面会加载当前浏览器中发布的最新 Schema 快照与远程物料清单。
        请先在设计器中点击「发布」。
      </div>
      <a-button type="primary" @click="goDesigner">返回设计器</a-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@/components/icon'
import { SchemaRenderer } from '../components'
import { loadPublished } from '../core/persistence'
import { createRuntime } from '../core/runtime'
import { restoreSchemaMaterials, setupLowCodePlatform } from '../core/setup'
import type { DeviceKind } from '../core/runtime'
import type { ApplicationSchema, PageSchema } from '../core/schema/types'

setupLowCodePlatform()

const route = useRoute()
const router = useRouter()

const published = loadPublished(
  String(route.query.app ?? 'low-code-demo'),
  route.query.version ? String(route.query.version) : undefined
)

if (published?.schema.materials) {
  restoreSchemaMaterials(published.schema.materials)
}

const schema = shallowRef<ApplicationSchema | undefined>(published?.schema)
const activePageId = shallowRef(schema.value?.pages[0]?.id ?? '')
const viewportWidth = shallowRef(window.innerWidth)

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

function refresh() {
  runtime?.refreshAutoQueries()
}

function goDesigner() {
  router.push('/template/low-code')
}

function onResize() {
  viewportWidth.value = window.innerWidth
}

onMounted(() => {
  window.addEventListener('resize', onResize)
  runtime?.refreshAutoQueries()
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
