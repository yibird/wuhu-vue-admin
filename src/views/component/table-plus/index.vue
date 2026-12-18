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
            :scroll="{ x: 2160 }"
            row-key="id"
            title="项目列表"
            description="工具栏内置刷新与列显隐，单元格通过 bodyCell 自定义。"
            @refresh="refreshProjects"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'name'">
                <span class="text-main font-600">{{ record.name }}</span>
              </template>
              <template v-else-if="column.key === 'code'">
                <span class="font-mono text-xs text-secondary">
                  {{ record.code }}
                </span>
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
              <template v-else-if="column.key === 'memberCount'">
                <span class="tabular-nums">{{ record.memberCount }} 人</span>
              </template>
              <template v-else-if="column.key === 'budget'">
                <span class="tabular-nums">¥{{ record.budget }} 万</span>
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
  code: string
  name: string
  owner: string
  department: string
  category: string
  status: '进行中' | '已完成' | '风险'
  priority: '高' | '中' | '低'
  progress: number
  memberCount: number
  budget: number
  milestone: string
  startDate: string
  deadline: string
  updatedAt: string
  remark: string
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
  {
    key: 'name',
    dataIndex: 'name',
    title: '项目名称',
    width: 180,
    fixed: 'left',
  },
  { key: 'code', dataIndex: 'code', title: '项目编号', width: 130 },
  { key: 'owner', dataIndex: 'owner', title: '负责人', width: 100 },
  {
    key: 'department',
    dataIndex: 'department',
    title: '所属部门',
    width: 120,
    filterType: 'select',
  },
  {
    key: 'category',
    dataIndex: 'category',
    title: '项目类型',
    width: 110,
    filterType: 'select',
  },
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
  {
    key: 'progress',
    dataIndex: 'progress',
    title: '进度',
    width: 160,
    filterType: 'number',
  },
  {
    key: 'memberCount',
    dataIndex: 'memberCount',
    title: '团队人数',
    width: 100,
    align: 'right',
    filterType: 'number',
  },
  {
    key: 'budget',
    dataIndex: 'budget',
    title: '预算',
    width: 110,
    align: 'right',
    filterType: 'number',
  },
  { key: 'milestone', dataIndex: 'milestone', title: '当前里程碑', width: 150 },
  {
    key: 'startDate',
    dataIndex: 'startDate',
    title: '开始日期',
    width: 120,
    filterType: 'date',
  },
  {
    key: 'deadline',
    dataIndex: 'deadline',
    title: '计划截止',
    width: 120,
    filterType: 'date',
  },
  {
    key: 'updatedAt',
    dataIndex: 'updatedAt',
    title: '更新时间',
    width: 160,
    filterType: 'date',
  },
  {
    key: 'remark',
    dataIndex: 'remark',
    title: '备注',
    width: 220,
    ellipsis: true,
  },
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
    code: 'PRJ-2026-01',
    name: '低代码设计器',
    owner: '高圆圆',
    department: '研发部',
    category: '平台研发',
    status: '进行中',
    priority: '高',
    progress: 72,
    memberCount: 12,
    budget: 180,
    milestone: '物料协议 2.0 联调',
    startDate: '2026-07-01',
    deadline: '2026-12-30',
    updatedAt: '2026-11-28 10:20',
    remark: '支持页面编排、变量绑定、数据源调试与运行时预览',
  },
  {
    id: 2,
    code: 'PRJ-2026-02',
    name: '审批流引擎',
    owner: '林更新',
    department: '研发部',
    category: '业务系统',
    status: '已完成',
    priority: '中',
    progress: 100,
    memberCount: 8,
    budget: 120,
    milestone: '全量灰度发布完成',
    startDate: '2026-05-10',
    deadline: '2026-11-20',
    updatedAt: '2026-11-26 18:04',
    remark: '覆盖串行/并行分支、加签转审、超时自动流转能力',
  },
  {
    id: 3,
    code: 'PRJ-2026-03',
    name: '经营分析看板',
    owner: '周星驰',
    department: '产品部',
    category: '数据分析',
    status: '风险',
    priority: '高',
    progress: 38,
    memberCount: 6,
    budget: 95,
    milestone: '指标口径对齐延期',
    startDate: '2026-09-01',
    deadline: '2026-12-15',
    updatedAt: '2026-11-25 09:12',
    remark: '跨部门营收统计口径待财务侧最终确认',
  },
  {
    id: 4,
    code: 'PRJ-2026-04',
    name: '知识库检索',
    owner: '赵敏',
    department: 'AI 平台部',
    category: '智能应用',
    status: '进行中',
    priority: '中',
    progress: 64,
    memberCount: 9,
    budget: 150,
    milestone: '混合向量召回压测',
    startDate: '2026-08-12',
    deadline: '2027-01-18',
    updatedAt: '2026-11-24 16:40',
    remark: '接入文档切片索引与权限隔离过滤，响应 P95 < 300ms',
  },
  {
    id: 5,
    code: 'PRJ-2026-05',
    name: '移动端适配',
    owner: '王若溪',
    department: '设计部',
    category: '体验升级',
    status: '已完成',
    priority: '低',
    progress: 100,
    memberCount: 5,
    budget: 60,
    milestone: '响应式验收归档',
    startDate: '2026-06-05',
    deadline: '2026-11-10',
    updatedAt: '2026-11-23 14:18',
    remark: '完成核心列表页、表单页及抽屉交互在窄屏下的适配',
  },
  {
    id: 6,
    code: 'PRJ-2026-06',
    name: '权限与审计',
    owner: '陈晓',
    department: '基础架构',
    category: '安全合规',
    status: '风险',
    priority: '高',
    progress: 25,
    memberCount: 7,
    budget: 110,
    milestone: '细粒度行级鉴权评审',
    startDate: '2026-10-08',
    deadline: '2027-01-31',
    updatedAt: '2026-11-22 11:05',
    remark: '需兼容历史角色权限映射并补齐敏感操作留痕审计',
  },
  {
    id: 7,
    code: 'PRJ-2026-07',
    name: '模板中心升级',
    owner: '沈牧',
    department: '产品部',
    category: '体验升级',
    status: '进行中',
    priority: '中',
    progress: 56,
    memberCount: 6,
    budget: 85,
    milestone: '行业模板市场上线',
    startDate: '2026-09-15',
    deadline: '2027-02-10',
    updatedAt: '2026-11-21 17:32',
    remark: '统一审批、报表、工作流模板的分类检索与一键复用',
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
  defaultPageSize: 5,
  pageSizeOptions: ['5', '10', '20', '50', '100'],
  showSizeChanger: true,
  showTotal: (total) => `共 ${total} 个项目`,
}

const memberPagination: TablePaginationConfig = {
  defaultPageSize: 6,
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
