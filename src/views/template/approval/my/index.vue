<template>
  <View :full="true" :padding="0">
    <div class="h-full min-h-0 flex flex-col overflow-hidden bg-page">
      <header
        class="page-enter page-enter--1 flex flex-none flex-wrap items-center gap-10 b-b-1-secondary bg-container px-12 py-10 sm:px-16"
      >
        <span
          class="size-38 flex flex-none items-center justify-center rounded-8 bg-primary/12 text-primary"
        >
          <Icon name="i-lucide:clipboard-check" :size="19" />
        </span>
        <div class="min-w-0 flex-1">
          <h1 class="m-0 text-base text-main font-700">我的审批</h1>
          <p class="m-0 mt-2 text-xs text-secondary">
            共 {{ total }} 个审批流，点击卡片进入流程设计器
          </p>
        </div>

        <a-input-search
          v-model:value="keyword"
          allow-clear
          class="w-full sm:w-220"
          placeholder="搜索审批名称/编码"
          @search="search"
        />
        <a-select
          v-model:value="categoryId"
          allow-clear
          class="w-full sm:w-150"
          placeholder="全部分组"
          :options="categoryOptions"
          @change="search"
        />
        <a-select
          v-model:value="state"
          allow-clear
          class="w-full sm:w-130"
          placeholder="全部状态"
          :options="stateOptions"
          @change="search"
        />
        <a-button @click="reset">重置</a-button>
        <a-button type="primary" @click="createDefinition">
          <template #icon><Icon name="i-lucide:plus" /></template>
          新建审批
        </a-button>
      </header>

      <main
        class="page-enter page-enter--2 min-h-0 flex-1 overflow-y-auto p-12 sm:p-16"
      >
        <Skeleton id="approval-my-list" :loading="loading">
          <a-empty
            v-if="!loading && list.length === 0"
            class="py-72"
            description="还没有审批流，先创建一个吧"
          >
            <a-button type="primary" @click="createDefinition">
              新建审批
            </a-button>
          </a-empty>

          <div
            v-else
            class="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
          >
            <ApprovalCard
              v-for="definition in displayList"
              :key="definition.id"
              :definition="definition"
              @open="openDesigner"
              @duplicate="duplicateDefinition"
              @remove="removeDefinition"
            />
          </div>
        </Skeleton>
      </main>

      <footer
        v-if="total > 0"
        class="page-enter page-enter--3 flex flex-none justify-center b-t-1-regular bg-container px-12 py-10"
      >
        <a-pagination
          :current="current"
          :page-size="pageSize"
          :page-size-options="[12, 24, 36]"
          :show-total="paginationTotalText"
          :total="total"
          show-size-changer
          @change="onPageChange"
        />
      </footer>
    </div>
  </View>
</template>

<script setup lang="ts">
import { Skeleton } from 'skullet/vue'
import { Icon } from '@/components/icon'
import { createEmptyApprovalSchema } from '@/components/approval-designer'
import { useTabs } from '@/hooks'
import { ApprovalCard } from '../components'
import { definitionStateOptions } from '../shared'
import { useApprovalList } from './hooks'
import type { ApprovalDefinitionResp } from '@/apis'

const { openRouteTab } = useTabs()

/**
 * 首次异步加载前供 skullet 测绘真实卡片网格结构的样本数据，避免把空态画成居中灰块
 */
const skeletonSamples: ApprovalDefinitionResp[] = Array.from(
  { length: 8 },
  (_, index) => ({
    id: `skeleton-approval-${index}`,
    name: '费用报销审批流程模板',
    code: 'APPROVAL_TEMPLATE_01',
    categoryId: 'cat-default',
    categoryName: '行政人事',
    icon: 'i-lucide:workflow',
    description:
      '覆盖发起申请、主管审批、财务复核与抄送归档的标准企业审批流程说明文本。',
    state: 'published',
    schema: createEmptyApprovalSchema(),
    nodeCount: 5,
    instanceCount: 128,
    ownerId: '1',
    ownerName: '管理员',
    dataStatus: true,
    deleted: false,
    version: 1,
    sort: index,
    unionId: index,
    createdBy: '管理员',
    updatedBy: '管理员',
    createdAt: '2026-10-18T09:30:00+08:00',
    updatedAt: '2026-10-18T09:30:00+08:00',
  })
)

const {
  categories,
  categoryId,
  current,
  keyword,
  list,
  loading,
  pageSize,
  state,
  total,
  duplicateDefinition,
  onPageChange,
  removeDefinition,
  reset,
  search,
} = useApprovalList()

const displayList = computed(() =>
  loading.value && list.value.length === 0 ? skeletonSamples : list.value
)

const categoryOptions = computed(() =>
  categories.value.map((category) => ({
    label: category.name,
    value: category.id,
  }))
)

const stateOptions = definitionStateOptions.map((item) => ({
  label: item.label,
  value: item.value,
}))

function openDesigner(definition: ApprovalDefinitionResp) {
  openRouteTab({
    path: '/template/approval/designer',
    title: definition.name,
    icon: definition.icon || 'i-lucide:workflow',
    query: { id: definition.id },
  })
}

function createDefinition() {
  openRouteTab({
    path: '/template/approval/designer',
    title: '新建审批流',
    icon: 'i-lucide:plus',
    query: { mode: 'create' },
  })
}

function paginationTotalText(value: number) {
  return `共 ${value} 个审批流`
}
</script>
