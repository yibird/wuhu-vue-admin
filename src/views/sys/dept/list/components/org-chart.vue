<template>
  <a-modal
    v-model:open="open"
    :footer="null"
    :width="1240"
    centered
    destroy-on-hidden
  >
    <template #title>
      <div class="flex flex-wrap items-center gap-12 pr-24">
        <span class="text-base text-main font-600">组织架构图</span>
        <span class="text-xs text-secondary font-400">
          {{ deptCount }} 个部门 · {{ postCount }} 个岗位
        </span>
      </div>
    </template>

    <div class="dept-org flex gap-12">
      <section
        class="dept-org-chart relative h-[calc(100vh-260px)] min-w-0 flex-1 overflow-hidden rounded-12 b-1-muted bg-secondary"
      >
        <div
          class="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-8 p-12"
        >
          <div class="pointer-events-auto w-236">
            <a-input
              v-model:value="keyword"
              allow-clear
              placeholder="搜索部门 / 岗位 / 负责人"
            >
              <template #prefix>
                <Icon name="i-lucide:search" :size="14" />
              </template>
            </a-input>
          </div>
          <a-button class="pointer-events-auto" @click="toggleExpandAll">
            <template #icon>
              <Icon
                :name="
                  expandedAll
                    ? 'i-lucide:fold-vertical'
                    : 'i-lucide:unfold-vertical'
                "
                :size="14"
              />
            </template>
            {{ expandedAll ? '收起全部' : '展开全部' }}
          </a-button>
          <a-button class="pointer-events-auto" @click="resetChartView">
            <template #icon>
              <Icon name="i-lucide:maximize" :size="14" />
            </template>
            复位视图
          </a-button>
        </div>

        <div v-if="loading" class="h-full flex-center">
          <a-spin />
        </div>

        <div v-else-if="depts.length === 0" class="h-full flex-center">
          <a-empty description="暂无部门数据" />
        </div>

        <OrgTree
          v-else
          ref="orgTreeRef"
          :center="true"
          :collapsable="true"
          :context-menu="false"
          :data="displayData"
          :expand-keys="effectiveExpandKeys"
          :horizontal="false"
          :keys="TREE_KEYS"
          :min-height="'100%'"
          :node-draggable="false"
          :scalable="true"
          :selected-key="selectedId || null"
          :wheel-zoom="'always'"
          class="h-full"
          empty-text="未找到匹配的部门或岗位"
          @node-click="handleNodeClick"
          @update:expand-keys="handleExpandKeysUpdate"
          @zoom="handleZoom"
        >
          <template #node="{ node }">
            <OrgNode
              :code="asChartNode(node).code"
              :count="asChartNode(node).children.length"
              :leader="asChartNode(node).leader"
              :name="asChartNode(node).name"
              :root="asChartNode(node).id === ROOT_ID"
              :selected="asChartNode(node).id === selectedId"
              :type="asChartNode(node).type"
            />
          </template>
        </OrgTree>

        <div
          v-if="!loading && depts.length > 0"
          class="absolute bottom-14 right-14 z-20 flex flex-col items-center gap-6"
        >
          <a-tooltip title="放大" placement="left">
            <button
              type="button"
              class="dept-org-tool-btn"
              aria-label="放大"
              @click="orgTreeRef?.zoomIn()"
            >
              <Icon name="i-lucide:plus" :size="15" />
            </button>
          </a-tooltip>
          <a-tooltip title="点击重置缩放" placement="left">
            <button
              type="button"
              class="dept-org-tool-btn tabular-nums text-11px"
              aria-label="重置缩放"
              @click="resetChartView"
            >
              {{ Math.round(scale * 100) }}%
            </button>
          </a-tooltip>
          <a-tooltip title="缩小" placement="left">
            <button
              type="button"
              class="dept-org-tool-btn"
              aria-label="缩小"
              @click="orgTreeRef?.zoomOut()"
            >
              <Icon name="i-lucide:minus" :size="15" />
            </button>
          </a-tooltip>
          <a-tooltip title="适应画布" placement="left">
            <button
              type="button"
              class="dept-org-tool-btn"
              aria-label="适应画布"
              @click="orgTreeRef?.fit()"
            >
              <Icon name="i-lucide:scan" :size="15" />
            </button>
          </a-tooltip>
        </div>

        <div
          class="pointer-events-none absolute bottom-12 left-12 z-20 flex flex-wrap items-center gap-10 text-xs text-secondary"
        >
          <span
            v-for="item in LEGEND"
            :key="item.label"
            class="flex items-center gap-4"
          >
            <span
              class="dept-org-accent size-8 flex-none rounded-full"
              :style="{ '--w-dept-node-accent': item.color }"
            />
            {{ item.label }}
          </span>
          <span class="hidden items-center gap-4 sm:flex">
            <Icon name="i-lucide:mouse-pointer-2" :size="12" />
            滚轮缩放 · 拖拽平移 · 点击查看详情
          </span>
        </div>
      </section>

      <Transition name="fade-slide-right">
        <aside
          v-if="selectedDept"
          class="w-236 flex flex-none flex-col rounded-12 b-1-muted bg-container p-14 shadow-xs"
        >
          <header class="flex items-start gap-8">
            <span
              class="dept-org-accent size-34 flex flex-none items-center justify-center rounded-8 text-white"
              :style="{ '--w-dept-node-accent': selectedAccent.color }"
            >
              <Icon :name="selectedAccent.icon" :size="18" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm text-main font-600">
                {{ selectedDept.name }}
              </div>
              <div class="mt-2 text-xs text-secondary">
                {{ selectedAccent.label }}
              </div>
            </div>
          </header>

          <dl class="mt-12 grid grid-cols-1 gap-8 text-xs">
            <div
              v-for="row in selectedRows"
              :key="row.label"
              class="flex items-start gap-8"
            >
              <dt class="w-56 flex-none text-secondary">{{ row.label }}</dt>
              <dd class="m-0 min-w-0 flex-1 break-all text-main">
                {{ row.value || '—' }}
              </dd>
            </div>
          </dl>

          <div class="mt-auto flex gap-8 pt-14">
            <a-button class="flex-1" size="small" @click="selectedId = ''">
              取消选中
            </a-button>
            <a-button
              class="flex-1"
              size="small"
              type="primary"
              @click="handleEdit"
            >
              编辑
            </a-button>
          </div>
        </aside>
      </Transition>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { OrgTree } from '@wuhu-vue-ui/org-tree'
import type {
  OrgTreeId,
  OrgTreeInstance,
  OrgTreeNode,
  OrgTreeZoomEvent,
} from '@wuhu-vue-ui/org-tree'
import { getDeptPageListApi, type SysDept, type DeptType } from '@/apis'
import { Icon } from '@/components/icon'
import { resolveDeptAccent } from '../data'
import OrgNode from './org-node.vue'

/** 虚拟根节点 ID:平铺数据中的多个顶级部门统一挂到它下面 */
const ROOT_ID = 'dept-org-root'

/** 图例:与节点卡片、详情面板共用同一套类型配色 */
const LEGEND = [resolveDeptAccent(1), resolveDeptAccent(2)]

const TREE_KEYS = {
  id: 'id',
  label: 'name',
  children: 'children',
} as const

interface OrgChartNode extends OrgTreeNode {
  /**
   * @desc 节点 ID
   */
  id: string
  /**
   * @desc 节点展示标签
   */
  label: string
  /**
   * @desc 上级节点 ID
   */
  parentId: string
  /**
   * @desc 节点名称
   */
  name: string
  /**
   * @desc 节点编码
   */
  code: string
  /**
   * @desc 节点类型(1:部门,2:岗位)
   */
  type: DeptType
  /**
   * @desc 负责人
   */
  leader: string
  /**
   * @desc 联系电话
   */
  phone: string
  /**
   * @desc 联系邮箱
   */
  email: string
  /**
   * @desc 子节点
   */
  children: OrgChartNode[]
}

const open = defineModel<boolean>('open', { required: true })

const emits = defineEmits<{
  edit: [id: string]
}>()

const loading = shallowRef(false)
const depts = shallowRef<SysDept[]>([])
const keyword = shallowRef('')
const selectedId = shallowRef('')
const scale = shallowRef(1)
const expandKeys = ref<OrgTreeId[]>([ROOT_ID])

const orgTreeRef = useTemplateRef<OrgTreeInstance>('orgTreeRef')

const tree = computed(() => buildOrgTree(depts.value))
const allBranchIds = computed(() => collectBranchIds(tree.value))
const displayTree = computed<OrgChartNode | null>(() => {
  const text = keyword.value.trim().toLowerCase()
  if (!text) return tree.value
  return filterOrgTree(tree.value, text)
})
const displayData = computed<OrgTreeNode[]>(() =>
  displayTree.value ? [displayTree.value] : []
)
const effectiveExpandKeys = computed<OrgTreeId[]>(() =>
  keyword.value.trim() ? collectBranchIds(displayTree.value) : expandKeys.value
)
const expandedAll = computed(
  () =>
    allBranchIds.value.length > 0 &&
    allBranchIds.value.every((id) => effectiveExpandKeys.value.includes(id))
)

const deptCount = computed(
  () => depts.value.filter((dept) => dept.type === 1).length
)
const postCount = computed(
  () => depts.value.filter((dept) => dept.type === 2).length
)
const selectedDept = computed(() =>
  depts.value.find((dept) => dept.id === selectedId.value)
)
const selectedAccent = computed(() =>
  resolveDeptAccent(selectedDept.value?.type ?? 1)
)
const parentName = computed(() => {
  const parent = depts.value.find(
    (dept) => dept.id === selectedDept.value?.parentId
  )
  return parent?.name ?? '顶级'
})
const childCount = computed(
  () => depts.value.filter((dept) => dept.parentId === selectedId.value).length
)
const selectedRows = computed(() => {
  const dept = selectedDept.value
  if (!dept) return []

  const isPost = dept.type === 2
  return [
    { label: isPost ? '岗位编码' : '部门编码', value: dept.code },
    { label: isPost ? '所属部门' : '上级部门', value: parentName.value },
    { label: '负责人', value: dept.leader },
    { label: '联系电话', value: dept.phone },
    { label: '联系邮箱', value: dept.email },
    { label: '直属下级', value: `${childCount.value} 个` },
  ]
})

watch(keyword, async () => {
  await nextTick()
  orgTreeRef.value?.center()
})

watch(open, async (value) => {
  if (!value) return

  keyword.value = ''
  selectedId.value = ''
  scale.value = 1
  expandKeys.value = [ROOT_ID]
  await loadDepts()
  await nextTick()
  orgTreeRef.value?.resetView()
})

/**
 * 平铺部门数据组装为单棵树
 *
 * 上级不在结果集内的节点(如跨页取数遗漏)挂到虚拟根节点下,避免整棵子树丢失。
 */
function buildOrgTree(items: SysDept[]): OrgChartNode {
  const nodes = new Map<string, OrgChartNode>()

  items.forEach((item) => {
    nodes.set(item.id, {
      id: item.id,
      label: item.name,
      parentId: item.parentId,
      name: item.name,
      code: item.code,
      type: item.type,
      leader: item.leader,
      phone: item.phone,
      email: item.email,
      children: [],
    })
  })

  const root: OrgChartNode = {
    id: ROOT_ID,
    label: '组织架构',
    parentId: '',
    name: '组织架构',
    code: '',
    type: 1,
    leader: '',
    phone: '',
    email: '',
    children: [],
  }

  nodes.forEach((node) => {
    const parent = nodes.get(node.parentId) ?? root
    parent.children.push(node)
  })

  return root
}

function filterOrgTree(node: OrgChartNode, query: string): OrgChartNode | null {
  const matchedChildren = node.children
    .map((child) => filterOrgTree(child, query))
    .filter((child): child is OrgChartNode => Boolean(child))

  const isMatch =
    node.id !== ROOT_ID &&
    [node.name, node.code, node.leader].some((field) =>
      String(field ?? '')
        .toLowerCase()
        .includes(query)
    )

  if (!isMatch && matchedChildren.length === 0) return null

  return {
    ...node,
    children: matchedChildren,
  }
}

function collectBranchIds(root: OrgChartNode | null): string[] {
  if (!root) return []
  const ids: string[] = []
  const walk = (node: OrgChartNode) => {
    if (node.children.length > 0) {
      ids.push(node.id)
      node.children.forEach(walk)
    }
  }
  walk(root)
  return ids
}

function asChartNode(node: OrgTreeNode): OrgChartNode {
  return node as OrgChartNode
}

function handleExpandKeysUpdate(keys: OrgTreeId[]) {
  if (keyword.value.trim()) return
  expandKeys.value = keys
}

function handleZoom(event: OrgTreeZoomEvent) {
  scale.value = event.scale
}

function handleNodeClick(node: OrgTreeNode) {
  const id = String(node.id ?? '')
  selectedId.value = id === ROOT_ID ? '' : id
}

function handleEdit() {
  const dept = selectedDept.value
  if (dept) emits('edit', dept.id)
}

async function toggleExpandAll() {
  if (expandedAll.value) {
    expandKeys.value = [ROOT_ID]
  } else {
    expandKeys.value = [...allBranchIds.value]
  }
  await nextTick()
  orgTreeRef.value?.resetView()
}

function resetChartView() {
  orgTreeRef.value?.resetView()
}

async function loadDepts() {
  loading.value = true
  try {
    const response = await getDeptPageListApi({ current: 1, pageSize: 1000 })
    depts.value = response.data?.list ?? []
  } catch {
    // 业务错误已由请求层统一提示,这里只保证不残留上一份数据
    depts.value = []
  } finally {
    loading.value = false
  }
}
</script>

<style lang="less">
@import '../token.less';

.dept-org-chart {
  background-image: radial-gradient(
    72% 58% at 50% 0%,
    color-mix(
      in srgb,
      rgb(var(--w-color-primary)) var(--w-dept-canvas-glow-opacity),
      transparent
    ),
    transparent var(--w-dept-canvas-glow-stop)
  );

  .w-org-tree {
    --w-org-tree-bg: transparent;
    --w-org-tree-card-bg: transparent;
    --w-org-tree-border: transparent;
    --w-org-tree-text: rgb(var(--w-text-main));
    --w-org-tree-text-muted: rgb(var(--w-text-secondary));
    --w-org-tree-accent: rgb(var(--w-color-primary));
    --w-org-tree-line-color: rgb(var(--w-border-regular));
    --w-org-tree-shadow: none;
    --w-org-tree-shadow-hover: none;
    --w-org-tree-shadow-selected: none;

    height: 100%;
    background: transparent;
    border: 0;
    border-radius: 0;
  }

  .w-org-tree__node-card {
    max-width: none;
    padding: 0;
    background: transparent;
    border: 0;
    border-radius: 0;
    box-shadow: none;

    &.is-selected {
      background: transparent;
      border-color: transparent;
      box-shadow: none;
    }
  }

  .w-org-tree__toggle {
    color: rgb(var(--w-text-secondary));
    background-color: rgb(var(--w-bg-overlay));
    border-color: rgb(var(--w-border-regular));
    box-shadow: var(--w-shadow-button);

    &:hover {
      color: #fff;
      background-image: linear-gradient(
        135deg,
        color-mix(in srgb, rgb(var(--w-color-primary)) 74%, #fff),
        rgb(var(--w-color-primary))
      );
      border-color: rgb(var(--w-color-primary));
      box-shadow: 0 4px 10px
        color-mix(
          in srgb,
          rgb(var(--w-color-primary)) var(--w-dept-node-accent-glow-opacity),
          transparent
        );
    }
  }
}

.dept-org-tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 30px;
  padding: 0;
  color: rgb(var(--w-text-secondary));
  cursor: pointer;
  background-color: rgb(var(--w-bg-overlay));
  border: 1px solid rgb(var(--w-border-regular));
  border-radius: 8px;
  transition:
    color 0.15s,
    background-color 0.15s,
    border-color 0.15s;

  &:hover {
    color: #fff;
    background-image: linear-gradient(
      135deg,
      color-mix(in srgb, rgb(var(--w-color-primary)) 74%, #fff),
      rgb(var(--w-color-primary))
    );
    border-color: rgb(var(--w-color-primary));
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px rgb(var(--w-color-primary) / 24%);
  }
}
</style>
