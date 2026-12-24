<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden">
    <div
      class="shrink-0 flex-between-center border-0 b-b-1-secondary px-10 py-8"
    >
      <span class="text-12px text-main font-600">
        页面列表 ({{ designer.pagesMeta.value.length }})
      </span>
      <a-button size="small" type="primary" @click="addModalOpen = true">
        <template #icon><Icon name="i-lucide:plus" :size="12" /></template>
        新建
      </a-button>
    </div>

    <div class="min-h-0 flex-1 w-full overflow-hidden">
      <Scrollbar class="h-full" :classes="{ wrap: 'overflow-x-hidden!' }">
        <div class="flex flex-col gap-12 p-10 w-full min-w-0 box-border">
          <!-- 页面列表 -->
          <div class="flex flex-col gap-6 min-w-0 w-full">
            <div
              v-for="page in designer.pagesMeta.value"
              :key="page.id"
              class="lc-page-item"
              :class="{ 'is-active': page.id === designer.activePageId.value }"
              @click="designer.setActivePage(page.id)"
            >
              <div class="flex-between-center gap-6">
                <div class="flex-y-center min-w-0 gap-6">
                  <Icon
                    name="i-lucide:file-code"
                    :size="14"
                    class="shrink-0"
                    :class="
                      page.id === designer.activePageId.value
                        ? 'text-primary'
                        : 'text-muted'
                    "
                  />
                  <span class="truncate text-12px text-main font-600">
                    {{ page.name }}
                  </span>
                </div>
                <div class="flex-y-center shrink-0 gap-2" @click.stop>
                  <a-tooltip title="页面初始化事件流 (onLoad)">
                    <button
                      class="toolbar-icon-button-sm"
                      type="button"
                      @click="openPageOnLoad(page.id)"
                    >
                      <Icon
                        name="i-lucide:workflow"
                        :size="12"
                        :class="page.onLoad?.length ? 'text-primary' : ''"
                      />
                    </button>
                  </a-tooltip>
                  <a-tooltip title="复制页面">
                    <button
                      class="toolbar-icon-button-sm"
                      type="button"
                      @click="designer.duplicatePage(page.id)"
                    >
                      <Icon name="i-lucide:copy" :size="12" />
                    </button>
                  </a-tooltip>
                  <a-tooltip
                    v-if="designer.pagesMeta.value.length > 1"
                    title="删除页面"
                  >
                    <button
                      class="toolbar-icon-button-sm"
                      type="button"
                      @click="confirmRemove(page.id, page.name)"
                    >
                      <Icon name="i-lucide:trash-2" :size="12" />
                    </button>
                  </a-tooltip>
                </div>
              </div>
              <div class="mt-3 flex-between-center gap-6 text-11px text-muted">
                <span class="min-w-0 flex-1 truncate font-mono">{{
                  page.path
                }}</span>
                <span
                  v-if="page.onLoad?.length"
                  class="shrink-0 rounded-4 bg-primary/10 px-5 py-0.5 text-10px text-primary"
                >
                  onLoad · {{ countEventFlowNodes(page.onLoad) }}步
                </span>
              </div>
            </div>
          </div>

          <!-- Marsview 场景模板库 -->
          <div
            class="flex flex-col gap-8 min-w-0 w-full border-0 b-t-1-secondary pt-12"
          >
            <div>
              <div class="text-12px text-main font-600">Marsview 场景模板</div>
              <div class="mt-2 text-11px text-muted">
                一键套用完整页面骨架、图表与事件流（支持 Ctrl+Z 撤销）
              </div>
            </div>

            <div class="flex flex-col gap-8 min-w-0 w-full">
              <div
                v-for="tpl in PAGE_SCENE_TEMPLATES"
                :key="tpl.id"
                class="min-w-0 w-full box-border overflow-hidden rounded-8 b-1-secondary bg-container p-10 transition-colors hover:border-primary/45"
              >
                <div class="flex-y-center gap-8">
                  <span
                    class="size-28 flex-center shrink-0 rounded-7"
                    :style="{
                      background: `${tpl.accent}18`,
                      color: tpl.accent,
                    }"
                  >
                    <Icon :name="tpl.icon" :size="15" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <div class="truncate text-12px text-main font-600">
                      {{ tpl.name }}
                    </div>
                    <div class="text-10px text-muted">{{ tpl.category }}</div>
                  </div>
                </div>
                <div class="mt-6 text-11px text-secondary leading-relaxed">
                  {{ tpl.description }}
                </div>
                <div class="mt-6 flex flex-wrap gap-4">
                  <span
                    v-for="tag in tpl.tags"
                    :key="tag"
                    class="rounded-4 bg-secondary px-5 py-1 text-10px text-muted font-mono"
                  >
                    {{ tag }}
                  </span>
                </div>
                <div class="mt-8 flex gap-6">
                  <a-button
                    size="small"
                    type="primary"
                    class="flex-1"
                    @click="applyTemplate(tpl, 'replace')"
                  >
                    套用替换
                  </a-button>
                  <a-button
                    size="small"
                    class="flex-1"
                    @click="applyTemplate(tpl, 'append')"
                  >
                    追加画布
                  </a-button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Scrollbar>
    </div>

    <a-modal
      v-model:open="addModalOpen"
      title="新建低代码页面"
      :width="420"
      ok-text="创建"
      cancel-text="取消"
      @ok="createPage"
    >
      <div class="grid gap-12 py-8">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">页面名称</span>
          <a-input v-model:value="newPageName" placeholder="例如：订单管理页" />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">路由路径</span>
          <a-input v-model:value="newPagePath" placeholder="/orders" />
        </label>
      </div>
    </a-modal>

    <EventFlow
      :open="onLoadOpen"
      :source-label="`页面「${onLoadPage?.name ?? ''}」`"
      event-label="页面加载 (onLoad)"
      event-name="onLoad"
      :flow="onLoadPage?.onLoad"
      @close="onLoadOpen = false"
      @save="savePageOnLoad"
    />
  </div>
</template>

<script setup lang="ts">
import { Modal, message } from 'antdv-next'
import { computed, shallowRef } from 'vue'
import { Icon } from '@/components'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'

import { countEventFlowNodes, PAGE_SCENE_TEMPLATES } from '../../core'
import type { PageSceneTemplate, EventFlowNode } from '../../core'
import { useDesignerContext } from '../../hooks'
import EventFlow from '../event-flow/event-flow.vue'

const designer = useDesignerContext()
const addModalOpen = shallowRef(false)
const newPageName = shallowRef('')
const newPagePath = shallowRef('')

const onLoadOpen = shallowRef(false)
const onLoadPageId = shallowRef('')

const onLoadPage = computed(() =>
  designer.pagesMeta.value.find((p) => p.id === onLoadPageId.value)
)

function createPage() {
  const name = newPageName.value.trim()
  if (!name) {
    message.warning('请输入页面名称')
    return
  }
  const rawPath = newPagePath.value.trim()
  const path = rawPath
    ? rawPath.startsWith('/')
      ? rawPath
      : `/${rawPath}`
    : `/page-${designer.pagesMeta.value.length + 1}`
  designer.addPage(name, path)
  newPageName.value = ''
  newPagePath.value = ''
  addModalOpen.value = false
  message.success(`已创建页面「${name}」`)
}

function confirmRemove(id: string, name: string) {
  Modal.confirm({
    title: `确认删除页面「${name}」？`,
    content: '可通过撤销 (Ctrl+Z) 恢复。',
    okText: '删除',
    okType: 'danger',
    cancelText: '取消',
    onOk: () => {
      designer.removePage(id)
      message.success('页面已删除')
    },
  })
}

function openPageOnLoad(pageId: string) {
  if (designer.activePageId.value !== pageId) {
    designer.setActivePage(pageId)
  }
  onLoadPageId.value = pageId
  onLoadOpen.value = true
}

function savePageOnLoad(flow: EventFlowNode[]) {
  if (!onLoadPageId.value) return
  designer.updatePageMeta(onLoadPageId.value, {
    onLoad: flow.length ? flow : undefined,
  })
  message.success('已更新页面初始化事件流')
}

function applyTemplate(tpl: PageSceneTemplate, mode: 'replace' | 'append') {
  const plan = tpl.build()
  if (designer.applyAiPlan(plan, mode)) {
    message.success(
      mode === 'replace'
        ? `已套用「${tpl.name}」模板`
        : `已将「${tpl.name}」追加到当前画布`
    )
  }
}
</script>

<style scoped lang="less">
.lc-page-item {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 8px 10px;
  overflow: hidden;
  cursor: pointer;
  background: rgb(var(--w-bg-container));
  border: 1px solid rgb(var(--w-border-secondary));
  border-radius: 7px;
  transition: all 140ms ease;

  &:hover {
    border-color: rgb(var(--w-color-primary) / 45%);
  }

  &.is-active {
    background: rgb(var(--w-color-primary) / 6%);
    border-color: rgb(var(--w-color-primary) / 55%);
  }
}
</style>
