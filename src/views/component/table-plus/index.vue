<template>
  <View :full="true" :padding="false" class="bg-page">
    <div
      class="h-full min-h-full w-full overflow-x-hidden overflow-y-auto p-16 md:p-20"
    >
      <section
        class="mx-auto max-w-1280 rounded-8 b-1-muted bg-container p-16 shadow-xs md:p-20"
      >
        <header
          class="mb-16 flex flex-wrap items-start justify-between gap-12 b-b-1-muted pb-14"
        >
          <div class="min-w-0">
            <h1 class="m-0 text-xl text-main font-600">TablePlus</h1>
            <p class="mb-0 mt-6 text-sm leading-22 text-secondary">
              表格容器：工具栏设置、列显隐与排序、高级筛选、导出、全屏、刷新、多选与分页。
            </p>
          </div>
          <a-tag color="blue">src/components/table-plus</a-tag>
        </header>

        <div class="grid gap-16">
          <TablePlus
            id="project-list"
            :columns="projectColumns"
            :data-source="projectData"
            :loading="projectLoading"
            :pagination="projectPagination"
            :scroll="{ x: 980 }"
            row-key="id"
            title="项目列表"
            description="工具栏内置刷新与列显隐，单元格通过 bodyCell 自定义。"
            @refresh="refreshProjects"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'name'">
                <span class="text-main font-600">{{ record.name }}</span>
              </template>
              <template v-else-if="column.key === 'status'">
                <a-tag
                  :color="statusMeta[record.status].color"
                  :bordered="false"
                >
                  {{ record.status }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'priority'">
                <a-tag
                  :color="priorityMeta[record.priority].color"
                  :bordered="false"
                >
                  {{ record.priority }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'progress'">
                <div class="flex items-center gap-8">
                  <a-progress
                    class="flex-1"
                    :percent="record.progress"
                    :show-info="false"
                    size="small"
                  />
                  <span
                    class="w-34 text-right text-xs text-secondary tabular-nums"
                  >
                    {{ record.progress }}%
                  </span>
                </div>
              </template>
              <template v-else-if="column.key === 'actions'">
                <div class="flex items-center gap-2">
                  <a-button
                    type="link"
                    size="small"
                    @click="editProject(record)"
                  >
                    编辑
                  </a-button>
                  <a-button
                    type="link"
                    size="small"
                    danger
                    @click="removeProject(record)"
                  >
                    删除
                  </a-button>
                </div>
              </template>
            </template>
          </TablePlus>

          <TablePlus
            id="member-list"
            :columns="memberColumns"
            :data-source="memberData"
            :pagination="memberPagination"
            :row-selection="memberRowSelection"
            :scroll="{ x: 760 }"
            row-key="id"
            striped
            title="成员与角色"
            description="开启多选与斑马纹，表头由 columns 配置生成。"
          >
            <template #headerRight>
              <span class="text-xs text-secondary">
                已选择 {{ selectedMemberKeys.length }} 人
              </span>
            </template>
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'status'">
                <a-tag
                  :color="memberStatusMeta[record.status].color"
                  :bordered="false"
                >
                  {{ record.status }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'name'">
                <div class="flex items-center gap-8">
                  <span
                    class="size-26 shrink-0 flex items-center justify-center rounded-full bg-primary/10 text-xs text-primary font-600"
                  >
                    {{ record.name.slice(0, 1) }}
                  </span>
                  <span class="text-main font-600">{{ record.name }}</span>
                </div>
              </template>
            </template>
          </TablePlus>
        </div>
      </section>
    </div>
  </View>
</template>

<script lang="ts" setup>
import { message } from 'antdv-next'
import { TablePlus, type TablePlusColumn } from '@/components/table-plus'
import type { TablePaginationConfig, TableRowSelection } from 'antdv-next'

interface ProjectRow extends Record<string, unknown> {
  id: number
  name: string
  owner: string
  status: '进行中' | '已完成' | '风险'
  priority: '高' | '中' | '低'
  progress: number
  updatedAt: string
}

interface MemberRow extends Record<string, unknown> {
  id: number
  name: string
  role: string
  department: string
  status: '在线' | '忙碌' | '离线'
  joinedAt: string
}

const statusMeta: Record<ProjectRow['status'], { color: string }> = {
  进行中: { color: 'processing' },
  已完成: { color: 'success' },
  风险: { color: 'error' },
}

const priorityMeta: Record<ProjectRow['priority'], { color: string }> = {
  高: { color: 'red' },
  中: { color: 'gold' },
  低: { color: 'green' },
}

const memberStatusMeta: Record<MemberRow['status'], { color: string }> = {
  在线: { color: 'success' },
  忙碌: { color: 'gold' },
  离线: { color: 'default' },
}

const projectColumns: TablePlusColumn<ProjectRow>[] = [
  { key: 'name', dataIndex: 'name', title: '项目名称', width: 200 },
  { key: 'owner', dataIndex: 'owner', title: '负责人', width: 100 },
  {
    key: 'status',
    dataIndex: 'status',
    title: '状态',
    width: 100,
    filterType: 'select',
    filterOptions: [
      { label: '进行中', value: '进行中' },
      { label: '已完成', value: '已完成' },
      { label: '风险', value: '风险' },
    ],
  },
  {
    key: 'priority',
    dataIndex: 'priority',
    title: '优先级',
    width: 90,
    filterType: 'select',
    filterOptions: [
      { label: '高', value: '高' },
      { label: '中', value: '中' },
      { label: '低', value: '低' },
    ],
  },
  { key: 'progress', dataIndex: 'progress', title: '进度', width: 180 },
  { key: 'updatedAt', dataIndex: 'updatedAt', title: '更新时间', width: 160 },
  { key: 'actions', title: '操作', width: 130, fixed: 'right' },
]

const memberColumns: TablePlusColumn<MemberRow>[] = [
  { key: 'name', dataIndex: 'name', title: '成员', width: 160 },
  {
    key: 'role',
    dataIndex: 'role',
    title: '角色',
    width: 120,
    filterType: 'select',
  },
  {
    key: 'department',
    dataIndex: 'department',
    title: '部门',
    width: 140,
    filterType: 'select',
  },
  {
    key: 'status',
    dataIndex: 'status',
    title: '状态',
    width: 100,
    filterType: 'select',
    filterOptions: [
      { label: '在线', value: '在线' },
      { label: '忙碌', value: '忙碌' },
      { label: '离线', value: '离线' },
    ],
  },
  { key: 'joinedAt', dataIndex: 'joinedAt', title: '加入时间', width: 140 },
]

const projectData = shallowRef<ProjectRow[]>([
  {
    id: 1,
    name: '低代码设计器',
    owner: '高圆圆',
    status: '进行中',
    priority: '高',
    progress: 72,
    updatedAt: '2026-11-28 10:20',
  },
  {
    id: 2,
    name: '审批流引擎',
    owner: '林更新',
    status: '已完成',
    priority: '中',
    progress: 100,
    updatedAt: '2026-11-26 18:04',
  },
  {
    id: 3,
    name: '经营分析看板',
    owner: '周星驰',
    status: '风险',
    priority: '高',
    progress: 38,
    updatedAt: '2026-11-25 09:12',
  },
  {
    id: 4,
    name: '知识库检索',
    owner: '赵敏',
    status: '进行中',
    priority: '中',
    progress: 64,
    updatedAt: '2026-11-24 16:40',
  },
  {
    id: 5,
    name: '移动端适配',
    owner: '王若溪',
    status: '已完成',
    priority: '低',
    progress: 100,
    updatedAt: '2026-11-23 14:18',
  },
  {
    id: 6,
    name: '权限与审计',
    owner: '陈晓',
    status: '风险',
    priority: '高',
    progress: 25,
    updatedAt: '2026-11-22 11:05',
  },
  {
    id: 7,
    name: '模板中心升级',
    owner: '沈牧',
    status: '进行中',
    priority: '中',
    progress: 56,
    updatedAt: '2026-11-21 17:32',
  },
])

const memberData: MemberRow[] = [
  {
    id: 1,
    name: '高圆圆',
    role: '产品经理',
    department: '产品部',
    status: '在线',
    joinedAt: '2025-03-12',
  },
  {
    id: 2,
    name: '林更新',
    role: '前端开发',
    department: '研发部',
    status: '忙碌',
    joinedAt: '2025-05-08',
  },
  {
    id: 3,
    name: '周星驰',
    role: '后端开发',
    department: '研发部',
    status: '在线',
    joinedAt: '2024-11-20',
  },
  {
    id: 4,
    name: '赵敏',
    role: '交互设计',
    department: '设计部',
    status: '离线',
    joinedAt: '2025-07-01',
  },
  {
    id: 5,
    name: '王若溪',
    role: '测试工程师',
    department: '质量部',
    status: '在线',
    joinedAt: '2025-01-16',
  },
  {
    id: 6,
    name: '陈晓',
    role: '项目经理',
    department: '项目部',
    status: '忙碌',
    joinedAt: '2024-08-29',
  },
  {
    id: 7,
    name: '沈牧',
    role: '运维工程师',
    department: '基础架构',
    status: '在线',
    joinedAt: '2025-09-10',
  },
]

const projectPagination: TablePaginationConfig = {
  pageSize: 5,
  showSizeChanger: true,
  showTotal: (total) => `共 ${total} 个项目`,
}

const memberPagination: TablePaginationConfig = {
  pageSize: 6,
  showSizeChanger: false,
  showTotal: (total) => `共 ${total} 位成员`,
}

const projectLoading = shallowRef(false)
let refreshTimer: ReturnType<typeof setTimeout> | undefined

const selectedMemberKeys = shallowRef<Array<string | number>>([])
const memberRowSelection = computed<TableRowSelection<MemberRow>>(() => ({
  selectedRowKeys: selectedMemberKeys.value,
  onChange: (keys) => {
    selectedMemberKeys.value = keys
  },
}))

function refreshProjects() {
  if (projectLoading.value) return

  projectLoading.value = true
  refreshTimer = setTimeout(() => {
    projectLoading.value = false
    message.success('项目数据已刷新')
  }, 700)
}

function editProject(record: ProjectRow) {
  message.info(`编辑「${record.name}」`)
}

function removeProject(record: ProjectRow) {
  projectData.value = projectData.value.filter((item) => item.id !== record.id)
  message.success(`已删除「${record.name}」`)
}

onBeforeUnmount(() => clearTimeout(refreshTimer))
</script>
