import { computed, reactive, shallowRef } from 'vue'
import { useClipboard } from '@vueuse/core'
import { message, Modal } from 'antdv-next'
import { allowMockFallback, resolveLlmConfig } from '@/apis'
import { isApiError } from '@/errors'
import { RENDER_FENCE } from '../json-render/fence'
import {
  createInitialChats,
  createInitialMessagesByChatId,
  createInitialTools,
  createModels,
  createPresets,
  createSharePlatforms,
} from '../data'
import {
  buildShareUrl,
  createChat,
  createMessage,
  formatFileSize,
  formatMessageTime,
} from '../utils'
import { useAgentStream } from './useAgentStream'
import type { ChatCompletionMessage, ChatCompletionRequest } from '@/apis'
import type {
  AgentAttachment,
  AgentGenerationConfig,
  AgentMessage,
  AgentMessageFeedback,
  AgentModel,
  AgentPreset,
  AgentQueuedTask,
  AgentThinking,
  AgentTool,
  AgentToolCall,
  ChatItem,
  SharePayload,
  SharePlatform,
} from '../components/types'

const MAX_ATTACHMENTS = 5
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024

interface MockScenarioPlan {
  thinking: AgentThinking
  toolCalls: AgentToolCall[]
  markdownIntro: string
  spec: Record<string, unknown>
  followUps: string[]
}

function waitAbortable(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false)
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve(true)
    }, ms)
    const onAbort = () => {
      window.clearTimeout(timer)
      resolve(false)
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

function buildMockScenario(
  prompt: string,
  enabledTools: AgentTool[],
  regenerated?: boolean
): MockScenarioPlan {
  const lower = prompt.toLowerCase()
  const toolLabels = enabledTools.length
    ? enabledTools.map((t) => t.label)
    : ['意图理解']

  if (/数据|指标|趋势|转化|留存|营收|渠道|漏斗|报表|gmv|看板/.test(lower)) {
    return {
      thinking: {
        summary: regenerated
          ? '已重新建模并生成交互式数据分析看板'
          : '已完成指标诊断与交互式看板构建',
        duration: '1.5s',
        steps: [
          `解析分析诉求：「${prompt.slice(0, 36)}」，锁定核心指标与时间维度。`,
          `调度 ${toolLabels.join('、')} 校验同比环比波动，定位关键拐点。`,
          '组装支持视图切换与图表形态切换的生成式看板。',
        ],
      },
      toolCalls: [
        {
          id: 'm-tc-1',
          label: '指标检索引擎',
          icon: 'i-lucide:database',
          status: 'done',
          detail: '聚合近 6 期核心业务指标',
          duration: '0.4s',
        },
        {
          id: 'm-tc-2',
          label: '异常归因模型',
          icon: 'i-lucide:sparkles',
          status: 'done',
          detail: '识别 2 处显著波动节点',
          duration: '0.5s',
        },
        {
          id: 'm-tc-3',
          label: '生成式视图引擎',
          icon: 'i-lucide:layout-dashboard',
          status: 'done',
          detail: '构建可交互数据看板',
          duration: '0.3s',
        },
      ],
      markdownIntro: [
        regenerated ? '### 已为你重新整理分析视角' : '### 核心数据洞察',
        '',
        '从近期趋势看，核心业务在 **高价值留存** 与 **私域转化** 上表现强劲，整体保持 **+16.8%** 增幅；但新客首购路径存在明显折损，建议重点优化承接页体验。',
        '',
        '> 下方看板支持直接切换 **「趋势图 / 明细表」** 与图表样式，点击操作按钮可继续深挖。',
      ].join('\n'),
      spec: {
        root: 'data-root',
        state: { view: 'chart' },
        elements: {
          'data-root': {
            type: 'Card',
            props: {
              title: '业务数据分析交互看板',
              subtitle: `主题：${prompt.slice(0, 28)}`,
              badge: 'Generative UI',
            },
            children: ['stats', 'tabs', 'chart-view', 'table-view', 'actions'],
          },
          stats: {
            type: 'Grid',
            props: { columns: 3, gap: 10 },
            children: ['s1', 's2', 's3'],
          },
          s1: {
            type: 'Stat',
            props: {
              label: '核心营收指数',
              value: 1624800,
              formatter: 'currency',
              trend: '+16.8%',
            },
            children: [],
          },
          s2: {
            type: 'Stat',
            props: {
              label: '次周留存率',
              value: 41.6,
              formatter: 'percent',
              trend: '+3.2%',
            },
            children: [],
          },
          s3: {
            type: 'Stat',
            props: {
              label: '获客成本 CAC',
              value: 48,
              formatter: 'currency',
              trend: '-8.5%',
            },
            children: [],
          },
          tabs: {
            type: 'Tabs',
            props: {
              value: { $bindState: '/view' },
              options: [
                { label: '趋势图表', value: 'chart' },
                { label: '分项明细', value: 'table' },
              ],
            },
            children: [],
          },
          'chart-view': {
            type: 'Chart',
            visible: { $state: '/view', eq: 'chart' },
            props: {
              type: 'bar',
              title: '各阶段转化表现（千次）',
              height: 240,
              switchable: true,
              rows: [
                { label: '曝光触达', value: 128 },
                { label: '点击访问', value: 64 },
                { label: '深度浏览', value: 42 },
                { label: '提交意向', value: 25 },
                { label: '完成成交', value: 16 },
              ],
            },
            children: [],
          },
          'table-view': {
            type: 'Table',
            visible: { $state: '/view', eq: 'table' },
            props: {
              columns: ['核心环节', '本期转化', '环比变化', '优化空间'],
              rows: [
                ['曝光 → 点击', '50.0%', '+2.4%', '稳定'],
                ['点击 → 深度浏览', '65.6%', '+1.8%', '良好'],
                ['深度浏览 → 意向', '59.5%', '-3.1%', '重点突破'],
                ['意向 → 成交', '64.0%', '+0.9%', '可提效'],
              ],
            },
            children: [],
          },
          actions: {
            type: 'Stack',
            props: { direction: 'row', gap: 8, wrap: true },
            children: ['act-1', 'act-2'],
          },
          'act-1': {
            type: 'Button',
            props: { label: '拆解优化执行计划', variant: 'primary' },
            on: {
              press: {
                action: 'ask',
                params: {
                  prompt: '请根据以上分析拆解一份两周可执行优化计划。',
                },
              },
            },
            children: [],
          },
          'act-2': {
            type: 'Button',
            props: { label: '整理管理层周报纪要', variant: 'default' },
            on: {
              press: {
                action: 'ask',
                params: {
                  prompt: '请把这些业务结论整理成一页周会纪要和待办事项。',
                },
              },
            },
            children: [],
          },
        },
      },
      followUps: [
        '按区域维度拆解增长差异',
        '输出针对性的两周执行清单',
        '评估提升转化率 1% 的营收弹性',
      ],
    }
  }

  if (/代码|审查|bug|性能|重构|pr|ts|vue|测试/.test(lower)) {
    return {
      thinking: {
        summary: '已完成代码风险扫描与修复建议生成',
        duration: '1.4s',
        steps: [
          '检查状态所有权、异步副作用清理、渲染性能与类型边界。',
          '汇总阻塞风险与可落地的重构方案，生成检查看板。',
        ],
      },
      toolCalls: [
        {
          id: 'm-cr-1',
          label: '静态规则扫描',
          icon: 'i-lucide:terminal',
          status: 'done',
          detail: '检测类型、响应式与清理逻辑',
          duration: '0.5s',
        },
        {
          id: 'm-cr-2',
          label: '视图引擎',
          icon: 'i-lucide:layout-dashboard',
          status: 'done',
          detail: '生成问题评估与修复清单',
          duration: '0.3s',
        },
      ],
      markdownIntro: [
        '### 代码审查报告',
        '',
        '核心逻辑健壮，建议重点关注 **异步竞态防护**、**浅层响应式优化** 与 **组件卸载资源释放** 三项：',
        '',
        '```ts',
        'const items = shallowRef<RecordItem[]>([])',
        'onBeforeUnmount(() => controller.abort())',
        '```',
      ].join('\n'),
      spec: {
        root: 'cr-root',
        elements: {
          'cr-root': {
            type: 'Card',
            props: {
              title: '代码质量诊断面板',
              subtitle: '按严重级别归类，支持勾选追踪修复进度',
              badge: '代码审查',
            },
            children: ['cr-grid', 'cr-alert', 'cr-list'],
          },
          'cr-grid': {
            type: 'Grid',
            props: { columns: 3, gap: 10 },
            children: ['cr-s1', 'cr-s2', 'cr-s3'],
          },
          'cr-s1': {
            type: 'Stat',
            props: { label: '高危项', value: 1, trend: '需修复' },
            children: [],
          },
          'cr-s2': {
            type: 'Stat',
            props: { label: '性能建议', value: 2, trend: '低成本高收益' },
            children: [],
          },
          'cr-s3': {
            type: 'Stat',
            props: {
              label: '类型覆盖率',
              value: 96,
              formatter: 'percent',
              trend: '+2.1%',
            },
            children: [],
          },
          'cr-alert': {
            type: 'Alert',
            props: {
              tone: 'warning',
              title: '建议统一收敛副作用清理边界',
              description:
                '检测到多处定时器与事件监听器分散在方法内部，建议集中在 onBeforeUnmount 中释放。',
            },
            children: [],
          },
          'cr-list': {
            type: 'Checklist',
            props: {
              title: '修复待办清单',
              items: [
                {
                  id: 'f1',
                  title: '补充请求取消令牌（AbortController）避免过期响应覆写',
                  meta: '影响范围：异步查询与切换场景',
                  priority: 'high',
                  checked: false,
                },
                {
                  id: 'f2',
                  title: '对大型只读列表切换为 shallowRef 减少深层 Proxy 追踪',
                  meta: '预计降低 35% 更新耗时',
                  priority: 'medium',
                  checked: false,
                },
                {
                  id: 'f3',
                  title: '执行 pnpm typecheck 与 pnpm lint 确认零告警',
                  meta: '合并前门禁校验',
                  priority: 'low',
                  checked: true,
                },
              ],
            },
            children: [],
          },
        },
      },
      followUps: [
        '补充关键边界条件的单元测试用例',
        '进一步分析首屏包体积优化方案',
      ],
    }
  }

  if (/会议|纪要|总结|周会|复盘/.test(lower)) {
    return {
      thinking: {
        summary: '已完成会议要点提炼与待办结构化',
        duration: '1.2s',
        steps: [
          '提取核心议题结论、已拍板决策与待确认风险。',
          '为每项待办补齐负责人、截止时间与优先级，生成可跟踪清单。',
        ],
      },
      toolCalls: [
        {
          id: 'm-mt-1',
          label: '文档解析',
          icon: 'i-lucide:file-text',
          status: 'done',
          detail: '识别 3 项关键决策与 4 项待办',
          duration: '0.4s',
        },
      ],
      markdownIntro: [
        '### 会议核心摘要',
        '',
        '本次对齐确认了 **版本上线节奏** 与 **核心体验优化范围**，所有跨团队依赖已明确接口人与验收窗口：',
        '',
        '1. **发布窗口**：核心功能锁定周四 18:00 提测，周五灰度 20% 流量。',
        '2. **体验目标**：交互响应 P95 控制在 **120ms** 以内，重点优化长对话导航与生成式卡片体验。',
      ].join('\n'),
      spec: {
        root: 'mt-root',
        elements: {
          'mt-root': {
            type: 'Card',
            props: {
              title: '会议纪要与行动追踪板',
              subtitle: '可直接勾选确认待办完成情况',
              badge: '已结构化',
            },
            children: ['mt-alert', 'mt-table', 'mt-checklist'],
          },
          'mt-alert': {
            type: 'Alert',
            props: {
              tone: 'info',
              title: '核心决策已达成共识',
              description:
                '优先交付高价值可视化交互能力，非核心边缘配置延后至下个迭代。',
            },
            children: [],
          },
          'mt-table': {
            type: 'Table',
            props: {
              columns: ['决策事项', '负责团队', '目标节点', '状态'],
              rows: [
                ['生成式 UI 规范冻结', '前端架构组', '周三 14:00', '已确认'],
                ['流式接口性能压测', '后端服务组', '周四 12:00', '进行中'],
                ['灰度监控与回滚演练', '运维质量组', '周五 10:00', '排期中'],
              ],
            },
            children: [],
          },
          'mt-checklist': {
            type: 'Checklist',
            props: {
              title: '会后跟进待办',
              items: [
                {
                  id: 'm1',
                  title: '同步评审纪要至项目群并确认依赖无遗漏',
                  meta: '负责人：项目经理 · 今日 18:00 前',
                  priority: 'high',
                  checked: true,
                },
                {
                  id: 'm2',
                  title: '输出交互式看板组件清单并补充验证用例',
                  meta: '负责人：前端团队 · 周四 16:00 前',
                  priority: 'high',
                  checked: false,
                },
                {
                  id: 'm3',
                  title: '准备灰度发布观察指标与异常回滚开关',
                  meta: '负责人：QA & SRE · 周五 10:00 前',
                  priority: 'medium',
                  checked: false,
                },
              ],
            },
            children: [],
          },
        },
      },
      followUps: ['生成面向全员的简洁公告文案', '补充风险应对预案'],
    }
  }

  return {
    thinking: {
      summary: regenerated
        ? '已重新规划任务路径并生成交互视图'
        : '已完成任务拆解与可执行看板构建',
      duration: '1.3s',
      steps: [
        `拆解目标：「${prompt.slice(0, 40)}」，梳理关键路径、约束条件与交付物。`,
        `结合已启用能力（${toolLabels.join('、')}）生成里程碑进度与可交互执行清单。`,
      ],
    },
    toolCalls: [
      {
        id: 'm-g-1',
        label: enabledTools[0]?.label ?? '任务规划器',
        icon: enabledTools[0]?.icon ?? 'i-lucide:compass',
        status: 'done',
        detail: '拆解 3 阶段目标与里程碑',
        duration: '0.4s',
      },
      {
        id: 'm-g-2',
        label: '生成式视图引擎',
        icon: 'i-lucide:layout-dashboard',
        status: 'done',
        detail: '渲染交互式执行看板',
        duration: '0.3s',
      },
    ],
    markdownIntro: [
      `### 任务拆解方案`,
      '',
      `已围绕 **「${prompt.slice(0, 42)}」** 规划出清晰的三阶段落地路径，并同步生成可勾选的执行看板：`,
      '',
      '1. **目标对齐与口径确认**：明确核心交付标准、量化指标与关键约束。',
      '2. **核心方案设计与快速验证**：优先交付最小闭环并收集真实反馈。',
      '3. **上线复盘与持续迭代**：固化监控指标、沉淀标准模板。',
    ].join('\n'),
    spec: {
      root: 'gen-root',
      elements: {
        'gen-root': {
          type: 'Card',
          props: {
            title: '可执行行动蓝图',
            subtitle: '支持实时勾选进度与一键追问细化',
            badge: '智能规划',
          },
          children: ['gen-prog', 'gen-checklist', 'gen-actions'],
        },
        'gen-prog': {
          type: 'Grid',
          props: { columns: 2, gap: 12 },
          children: ['gp-1', 'gp-2'],
        },
        'gp-1': {
          type: 'Progress',
          props: {
            label: '阶段一：目标拆解与方案确认',
            value: 100,
            tone: 'success',
            hint: '已完成核心结构梳理',
          },
          children: [],
        },
        'gp-2': {
          type: 'Progress',
          props: {
            label: '阶段二：核心任务落地推进',
            value: 35,
            tone: 'primary',
            hint: '待按清单逐项推进验收',
          },
          children: [],
        },
        'gen-checklist': {
          type: 'Checklist',
          props: {
            title: '关键里程碑清单',
            items: [
              {
                id: 'g1',
                title: '确认验收指标、核心受众与边界约束',
                meta: 'Day 1 · 降低返工风险',
                priority: 'high',
                checked: true,
              },
              {
                id: 'g2',
                title: '完成核心原型与数据指标验证闭环',
                meta: 'Day 2–3 · 优先攻克高价值环节',
                priority: 'high',
                checked: false,
              },
              {
                id: 'g3',
                title: '组织灰度评审、收集反馈并沉淀复盘结论',
                meta: 'Day 4–5 · 形成可复用经验',
                priority: 'medium',
                checked: false,
              },
            ],
          },
          children: [],
        },
        'gen-actions': {
          type: 'Stack',
          props: { direction: 'row', gap: 8, wrap: true },
          children: ['gb-1', 'gb-2'],
        },
        'gb-1': {
          type: 'Button',
          props: { label: '用数据分析验证方案收益', variant: 'primary' },
          on: {
            press: {
              action: 'ask',
              params: {
                prompt: '请基于业务数据测算这套执行方案的预期收益并生成图表。',
              },
            },
          },
          children: [],
        },
        'gb-2': {
          type: 'Button',
          props: { label: '梳理潜在风险清单', variant: 'default' },
          on: {
            press: {
              action: 'ask',
              params: {
                prompt: '请列出该方案落地过程中最关键的 3 个风险及预案。',
              },
            },
          },
          children: [],
        },
      },
    },
    followUps: [
      '把这份计划细化到每日排期表',
      '生成对应的业务数据评估看板',
      '输出项目启动会议纪要模板',
    ],
  }
}

export function useAgent() {
  // --- Data (static, created once) ---
  const models: AgentModel[] = createModels()
  const presets: AgentPreset[] = createPresets()
  const sharePlatforms: SharePlatform[] = createSharePlatforms()

  // --- Reactive state ---
  const tools = shallowRef<AgentTool[]>(createInitialTools())
  const chats = shallowRef<ChatItem[]>(createInitialChats())
  const activeChatId = shallowRef(chats.value[0]?.id ?? '')
  const selectedModelId = shallowRef(models[0]?.id ?? '')
  const draftAttachments = shallowRef<AgentAttachment[]>([])
  const generationConfig = reactive<AgentGenerationConfig>({
    temperature: 0.7,
    topP: 0.9,
    maxTokens: 2048,
  })
  const messagesByChatId = shallowRef<Record<string, AgentMessage[]>>(
    createInitialMessagesByChatId()
  )
  const queuedByChatId = shallowRef<Record<string, AgentQueuedTask[]>>({})
  const shareModalOpen = shallowRef(false)
  const sharedMessage = shallowRef<AgentMessage>()
  const mockControllers = new Map<string, AbortController>()

  // --- Streaming ---
  const {
    run: runStream,
    stop: stopRemoteStream,
    isStreaming: isRemoteStreaming,
  } = useAgentStream({
    onFlush: (chunks) => {
      const next = { ...messagesByChatId.value }
      let changed = false

      for (const chunk of chunks) {
        const list = next[chunk.chatId]
        if (!list) continue

        const index = list.findIndex((item) => item.id === chunk.messageId)
        if (index === -1) continue

        const updated = [...list]
        updated[index] = { ...updated[index], content: chunk.content }
        next[chunk.chatId] = updated
        changed = true
      }

      if (changed) messagesByChatId.value = next
    },
  })

  function stopStream(chatId: string) {
    stopRemoteStream(chatId)
    mockControllers.get(chatId)?.abort()
    mockControllers.delete(chatId)
  }

  function isStreaming(chatId: string) {
    return isRemoteStreaming(chatId) || mockControllers.has(chatId)
  }

  // --- Clipboard ---
  const { copy, isSupported } = useClipboard({ legacy: true })

  // --- Computed ---
  const activeChat = computed(() =>
    chats.value.find((item) => item.id === activeChatId.value)
  )

  const activeMessages = computed(
    () => messagesByChatId.value[activeChatId.value] ?? []
  )

  const activeQueuedTasks = computed(
    () => queuedByChatId.value[activeChatId.value] ?? []
  )

  const activeModel = computed(
    () => models.find((item) => item.id === selectedModelId.value) ?? models[0]
  )

  /** 待分享消息对应会话的链接，带上会话与消息标识便于定位 */
  const shareUrl = computed(() => {
    if (!sharedMessage.value) return ''

    const url = new URL(window.location.href)
    url.search = ''
    url.hash = ''
    url.searchParams.set('chat', activeChatId.value)
    url.searchParams.set('message', sharedMessage.value.id)
    return url.toString()
  })

  const sharePayload = computed<SharePayload>(() => ({
    url: shareUrl.value,
    title: `${activeChat.value?.title ?? 'Agent 会话'} - Wuhu AI`,
    text: sharedMessage.value?.content ?? '',
  }))

  // --- Internal helpers ---
  function setChatStatus(id: string, status: ChatItem['status']) {
    chats.value = chats.value.map((item) =>
      item.id === id ? { ...item, status, updateTime: '刚刚' } : item
    )
  }

  function updateChatMessageCount(id: string) {
    const count = messagesByChatId.value[id]?.length ?? 0
    chats.value = chats.value.map((item) =>
      item.id === id ? { ...item, messages: count, updateTime: '刚刚' } : item
    )
  }

  function appendMessage(chatId: string, messageItem: AgentMessage) {
    const currentMessages = messagesByChatId.value[chatId] ?? []
    messagesByChatId.value = {
      ...messagesByChatId.value,
      [chatId]: [...currentMessages, messageItem],
    }
    updateChatMessageCount(chatId)
  }

  function replaceMessage(chatId: string, messageItem: AgentMessage) {
    const currentMessages = messagesByChatId.value[chatId] ?? []
    messagesByChatId.value = {
      ...messagesByChatId.value,
      [chatId]: currentMessages.map((item) =>
        item.id === messageItem.id ? messageItem : item
      ),
    }
    updateChatMessageCount(chatId)
  }

  function patchMessage(
    chatId: string,
    messageId: string,
    patch: Partial<AgentMessage>
  ) {
    const currentMessages = messagesByChatId.value[chatId]
    if (!currentMessages) return
    const index = currentMessages.findIndex((item) => item.id === messageId)
    if (index === -1) return

    const updated = [...currentMessages]
    updated[index] = { ...updated[index], ...patch }
    messagesByChatId.value = {
      ...messagesByChatId.value,
      [chatId]: updated,
    }
  }

  function getEnabledTools() {
    return tools.value.filter((item) => item.enabled)
  }

  async function runMockAgentStream(
    chatId: string,
    messageId: string,
    prompt: string,
    regenerated?: boolean
  ): Promise<{
    content: string
    aborted: boolean
    thinking: AgentThinking
    toolCalls: AgentToolCall[]
    followUps: string[]
  }> {
    const controller = new AbortController()
    mockControllers.set(chatId, controller)
    const { signal } = controller

    const scenario = buildMockScenario(prompt, getEnabledTools(), regenerated)
    let accumulated = ''

    try {
      // Stage 1: 逐步展示思考链路与工具调用
      const runningTools: AgentToolCall[] = scenario.toolCalls.map((tool) => ({
        ...tool,
        status: 'running',
      }))
      patchMessage(chatId, messageId, {
        content: '',
        thinking: {
          summary: '正在理解问题并调度工具...',
          steps: [scenario.thinking.steps[0]],
        },
        toolCalls: runningTools,
      })

      for (let i = 0; i < scenario.toolCalls.length; i += 1) {
        if (!(await waitAbortable(220, signal))) {
          return {
            content: accumulated,
            aborted: true,
            thinking: scenario.thinking,
            toolCalls: runningTools,
            followUps: [],
          }
        }
        runningTools[i] = { ...scenario.toolCalls[i], status: 'done' }
        patchMessage(chatId, messageId, {
          thinking: {
            summary:
              i === scenario.toolCalls.length - 1
                ? scenario.thinking.summary
                : `正在执行 ${scenario.toolCalls[i].label}...`,
            duration: scenario.thinking.duration,
            steps: scenario.thinking.steps.slice(0, i + 2),
          },
          toolCalls: [...runningTools],
        })
      }

      // Stage 2: 流式输出 Markdown 正文
      const intro = scenario.markdownIntro
      const stepSize = 8
      for (let cursor = 0; cursor < intro.length; cursor += stepSize) {
        accumulated = intro.slice(0, cursor + stepSize)
        patchMessage(chatId, messageId, { content: accumulated })
        if (!(await waitAbortable(26, signal))) {
          return {
            content: accumulated,
            aborted: true,
            thinking: scenario.thinking,
            toolCalls: scenario.toolCalls,
            followUps: [],
          }
        }
      }

      // Stage 3: 开启生成式 UI 骨架占位 -> 渲染完整交互视图
      const pendingFence = `${intro}\n\n\`\`\`${RENDER_FENCE}\n{"root":`
      patchMessage(chatId, messageId, { content: pendingFence })
      if (!(await waitAbortable(340, signal))) {
        return {
          content: intro,
          aborted: true,
          thinking: scenario.thinking,
          toolCalls: scenario.toolCalls,
          followUps: [],
        }
      }

      const fullContent = `${intro}\n\n\`\`\`${RENDER_FENCE}\n${JSON.stringify(scenario.spec)}\n\`\`\``
      return {
        content: fullContent,
        aborted: false,
        thinking: scenario.thinking,
        toolCalls: scenario.toolCalls,
        followUps: scenario.followUps,
      }
    } finally {
      if (mockControllers.get(chatId) === controller) {
        mockControllers.delete(chatId)
      }
    }
  }

  async function startAgentReply(
    chatId: string,
    options: {
      prompt: string
      regenerated?: boolean
      replaceId?: string
      injectUserMessage?: boolean
    }
  ) {
    stopStream(chatId)

    const thinkingMessage = createMessage('assistant', '', undefined, {
      model: activeModel.value?.name,
      status: 'thinking',
      tools: getEnabledTools().map((item) => item.label),
      thinking: {
        summary: options.regenerated
          ? '正在重新思考并优化回答...'
          : '正在分析任务上下文...',
        steps: ['解析当前上下文、模型能力与工具配置'],
      },
      regenerated: options.regenerated,
    })

    if (options.replaceId) {
      replaceMessage(chatId, { ...thinkingMessage, id: options.replaceId })
    } else {
      appendMessage(chatId, thinkingMessage)
    }

    const messageId = options.replaceId ?? thinkingMessage.id
    const history: ChatCompletionMessage[] = (
      messagesByChatId.value[chatId] ?? []
    )
      .filter((item) => item.id !== messageId)
      .map((item) => ({ role: item.role, content: item.content }))

    if (options.injectUserMessage) {
      history.push({ role: 'user', content: options.prompt })
    }

    // 视图能力说明依赖 catalog,按需加载以免把 arktype 打进首屏
    const { SYSTEM_PROMPT } = await import('../json-render/system-prompt')
    const request: ChatCompletionRequest = {
      model: activeModel.value?.id ?? resolveLlmConfig().model,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history],
      stream: true,
      temperature: generationConfig.temperature,
      top_p: generationConfig.topP,
      max_tokens: generationConfig.maxTokens,
    }

    const result = await runStream({
      target: { chatId, messageId },
      request,
    })
    const failureText = isApiError(result.error)
      ? result.error.message
      : '请稍后重试'

    let content = result.content
    let aborted = result.aborted
    let finalThinking: AgentThinking | undefined = thinkingMessage.thinking
    let finalToolCalls: AgentToolCall[] | undefined
    let finalFollowUps: string[] | undefined

    if (result.aborted) {
      if (!content.trim()) {
        content = '已停止生成。你可以调整提示词后重新发送，或点击重新生成。'
      }
      finalThinking = {
        summary: '已停止生成',
        steps: thinkingMessage.thinking?.steps ?? [],
      }
    } else if (result.error) {
      if (allowMockFallback() && !content.trim()) {
        const mockResult = await runMockAgentStream(
          chatId,
          messageId,
          options.prompt,
          options.regenerated
        )
        content =
          mockResult.content.trim() ||
          '已停止生成。你可以调整提示词后重新发送，或点击重新生成。'
        aborted = mockResult.aborted
        finalThinking = mockResult.thinking
        finalToolCalls = mockResult.toolCalls
        finalFollowUps = mockResult.aborted ? undefined : mockResult.followUps
      } else if (!content.trim()) {
        content = `生成失败：${failureText}`
        finalThinking = {
          summary: '本次生成未完成',
          steps: thinkingMessage.thinking?.steps ?? [],
        }
      } else {
        content += `\n\n> 生成中断：${failureText}`
        finalThinking = {
          summary: '生成中途中断',
          steps: thinkingMessage.thinking?.steps ?? [],
        }
      }
    } else {
      finalThinking = {
        summary: '已完成推理与生成',
        steps: ['已结合上下文与可用能力完成回答'],
      }
    }

    replaceMessage(chatId, {
      ...thinkingMessage,
      id: messageId,
      content,
      createTime: formatMessageTime(),
      status: 'done',
      thinking: finalThinking,
      toolCalls: finalToolCalls,
      followUps: finalFollowUps,
    })

    if (!aborted) {
      const chatQueue = queuedByChatId.value[chatId] ?? []
      const chatStillExists = chats.value.some((item) => item.id === chatId)
      if (chatStillExists && chatQueue.length > 0) {
        const [nextTask, ...rest] = chatQueue
        queuedByChatId.value = {
          ...queuedByChatId.value,
          [chatId]: rest,
        }
        dispatchUserPrompt(chatId, nextTask.prompt, nextTask.attachments ?? [])
        return
      }
    }

    setChatStatus(chatId, aborted ? 'paused' : 'ready')
  }

  function dispatchUserPrompt(
    chatId: string,
    content: string,
    attachments: AgentAttachment[]
  ) {
    const chat = chats.value.find((item) => item.id === chatId)
    if (!chat) return

    const userMessage = createMessage('user', content, undefined, {
      attachments,
    })
    appendMessage(chatId, userMessage)

    const titleShouldUpdate = (chat.messages ?? 0) === 0
    chats.value = chats.value.map((item) =>
      item.id === chatId
        ? {
            ...item,
            title: titleShouldUpdate ? content.slice(0, 18) : item.title,
            description: content,
            status: 'running',
            tag: activeModel.value?.type ?? item.tag,
            archived: false,
            updateTime: '刚刚',
          }
        : item
    )

    void startAgentReply(chatId, { prompt: content })
  }

  function deleteChat(id: string) {
    stopStream(id)

    const nextChats = chats.value.filter((item) => item.id !== id)
    chats.value = nextChats
    const { [id]: _removedMessages, ...restMessages } = messagesByChatId.value
    messagesByChatId.value = restMessages
    const { [id]: _removedQueue, ...restQueue } = queuedByChatId.value
    queuedByChatId.value = restQueue

    if (activeChatId.value === id) {
      activeChatId.value =
        nextChats.find((item) => !item.archived)?.id ?? nextChats[0]?.id ?? ''
    }

    if (!nextChats.length) {
      handleCreateChat()
    }
  }

  function copyText(text: string, successText: string) {
    if (!isSupported.value) {
      message.warning('当前环境不支持复制')
      return
    }

    copy(text)
      .then(() => {
        message.success(successText)
      })
      .catch(() => {
        message.warning('复制失败，请手动复制')
      })
  }

  // --- Event handlers ---
  function handleChatChange(id: string) {
    activeChatId.value = id
  }

  function handleCreateChat() {
    const chat = createChat()
    chats.value = [chat, ...chats.value]
    messagesByChatId.value = {
      ...messagesByChatId.value,
      [chat.id]: [],
    }
    activeChatId.value = chat.id
    draftAttachments.value = []
  }

  function handleDeleteChat(id: string) {
    deleteChat(id)
  }

  function handleArchiveChat(id: string) {
    chats.value = chats.value.map((item) =>
      item.id === id ? { ...item, archived: !item.archived } : item
    )
    message.success('会话状态已更新')
  }

  function handlePinChat(id: string) {
    chats.value = chats.value.map((item) =>
      item.id === id ? { ...item, pinned: !item.pinned } : item
    )
  }

  function handleRenameChat(id: string, title: string) {
    const nextTitle = title.trim()
    if (!nextTitle) return

    const chat = chats.value.find((item) => item.id === id)
    if (!chat || chat.title === nextTitle) return

    chats.value = chats.value.map((item) =>
      item.id === id ? { ...item, title: nextTitle, updateTime: '刚刚' } : item
    )
  }

  function handleSelectModel(id: string) {
    selectedModelId.value = id
  }

  function handleToggleTool(key: string, enabled: boolean) {
    tools.value = tools.value.map((item) =>
      item.key === key ? { ...item, enabled } : item
    )
  }

  function handleUpdateConfig(config: Partial<AgentGenerationConfig>) {
    Object.assign(generationConfig, config)
  }

  function handleAddAttachments(files: File[]) {
    const availableCount = MAX_ATTACHMENTS - draftAttachments.value.length
    if (availableCount <= 0) {
      message.warning(`最多添加 ${MAX_ATTACHMENTS} 个附件`)
      return
    }

    const oversizedFiles = files.filter(
      (file) => file.size > MAX_ATTACHMENT_SIZE
    )
    const acceptedFiles = files
      .filter((file) => file.size <= MAX_ATTACHMENT_SIZE)
      .slice(0, availableCount)

    if (oversizedFiles.length) {
      message.warning(`${oversizedFiles.length} 个附件超过 10MB，已跳过`)
    }
    if (files.length - oversizedFiles.length > availableCount) {
      message.warning(`最多添加 ${MAX_ATTACHMENTS} 个附件，超出部分已跳过`)
    }

    const nextAttachments = acceptedFiles.map((file) => ({
      id: `file-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      size: file.size,
      type: file.type || file.name.split('.').pop() || 'file',
    }))

    draftAttachments.value = [...draftAttachments.value, ...nextAttachments]
    if (nextAttachments.length) {
      message.success(
        `已添加 ${nextAttachments.length} 个附件：${nextAttachments
          .map((item) => `${item.name}(${formatFileSize(item.size)})`)
          .join('、')}`
      )
    }
  }

  function handleRemoveAttachment(id: string) {
    draftAttachments.value = draftAttachments.value.filter(
      (item) => item.id !== id
    )
  }

  function handleOptimizePrompt(prompt: string) {
    message.success(prompt ? '已优化提示词' : '已生成任务模板')
  }

  function handleCopyShare() {
    const chat = activeChat.value
    if (!chat) {
      message.warning('当前没有可分享的会话')
      return
    }
    if (!isSupported.value) {
      message.warning('当前环境不支持复制')
      return
    }

    copy(`${chat.title}\n${chat.description ?? ''}`)
      .then(() => {
        message.success('会话摘要已复制')
      })
      .catch(() => {
        message.warning('复制失败，请手动复制')
      })
  }

  function handleCopyMessage(messageItem: AgentMessage) {
    copyText(messageItem.content, '消息内容已复制')
  }

  function handleCopyCode(code: string) {
    copyText(code, '代码已复制')
  }

  function handleShareMessage(messageItem: AgentMessage) {
    sharedMessage.value = messageItem
    shareModalOpen.value = true
  }

  function handleCopyShareLink() {
    if (!shareUrl.value) return
    copyText(shareUrl.value, '分享链接已复制')
  }

  function handleShareToPlatform(platform: SharePlatform) {
    const target = buildShareUrl(platform.key, sharePayload.value)
    if (!target) {
      copyText(shareUrl.value, '链接已复制，请打开微信粘贴发送')
      return
    }

    window.open(target, '_blank', 'noopener,noreferrer')
  }

  function handleEditMessage(id: string, content: string) {
    const chatId = activeChatId.value
    const msgs = messagesByChatId.value[chatId] ?? []
    if (!msgs.some((item) => item.id === id)) return

    messagesByChatId.value = {
      ...messagesByChatId.value,
      [chatId]: msgs.map((item) =>
        item.id === id ? { ...item, content } : item
      ),
    }
    updateChatMessageCount(chatId)
    message.success('消息已更新')
  }

  function handleFeedbackMessage(id: string, feedback: AgentMessageFeedback) {
    const chatId = activeChatId.value
    const msgs = messagesByChatId.value[chatId] ?? []
    messagesByChatId.value = {
      ...messagesByChatId.value,
      [chatId]: msgs.map((item) =>
        item.id === id
          ? {
              ...item,
              feedback: item.feedback === feedback ? undefined : feedback,
            }
          : item
      ),
    }
  }

  function handleDeleteMessage(messageItem: AgentMessage) {
    const chatId = activeChatId.value
    Modal.confirm({
      title: '删除消息',
      content: '删除后无法在当前演示会话中恢复这条消息。',
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: () => {
        if (messageItem.status === 'thinking') {
          stopStream(chatId)
          setChatStatus(chatId, 'paused')
        }

        const msgs = messagesByChatId.value[chatId] ?? []
        messagesByChatId.value = {
          ...messagesByChatId.value,
          [chatId]: msgs.filter((item) => item.id !== messageItem.id),
        }
        updateChatMessageCount(chatId)
      },
    })
  }

  function handleClearMessages() {
    const chat = activeChat.value
    if (!chat) return

    Modal.confirm({
      title: '清空当前会话',
      content: `确定清空「${chat.title}」的全部消息吗？`,
      okText: '清空',
      okType: 'danger',
      cancelText: '取消',
      onOk: () => {
        if (isStreaming(chat.id)) {
          stopStream(chat.id)
          setChatStatus(chat.id, 'paused')
        }
        messagesByChatId.value = {
          ...messagesByChatId.value,
          [chat.id]: [],
        }
        updateChatMessageCount(chat.id)
      },
    })
  }

  function handleEnqueue(prompt: string) {
    const content = prompt.trim()
    const chat = activeChat.value
    if (!content || !chat) return

    const currentQueue = queuedByChatId.value[chat.id] ?? []
    const task: AgentQueuedTask = {
      id: `queue-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      prompt: content,
      attachments: draftAttachments.value.length
        ? [...draftAttachments.value]
        : undefined,
      createTime: formatMessageTime(),
    }

    queuedByChatId.value = {
      ...queuedByChatId.value,
      [chat.id]: [...currentQueue, task],
    }
    draftAttachments.value = []
    message.success(`已加入发送队列（第 ${currentQueue.length + 1} 项）`)
  }

  function handleReorderQueue(items: AgentQueuedTask[]) {
    const chatId = activeChatId.value
    if (!chatId) return

    queuedByChatId.value = {
      ...queuedByChatId.value,
      [chatId]: items,
    }
  }

  function handleEditQueueItem(id: string, prompt: string) {
    const nextPrompt = prompt.trim()
    const chatId = activeChatId.value
    if (!chatId || !nextPrompt) return

    const currentQueue = queuedByChatId.value[chatId] ?? []
    if (!currentQueue.some((item) => item.id === id)) return

    queuedByChatId.value = {
      ...queuedByChatId.value,
      [chatId]: currentQueue.map((item) =>
        item.id === id ? { ...item, prompt: nextPrompt } : item
      ),
    }
    message.success('排队任务已更新')
  }

  function handleDeleteQueueItem(id: string) {
    const chatId = activeChatId.value
    if (!chatId) return

    const currentQueue = queuedByChatId.value[chatId] ?? []
    queuedByChatId.value = {
      ...queuedByChatId.value,
      [chatId]: currentQueue.filter((item) => item.id !== id),
    }
  }

  function handleClearQueue() {
    const chatId = activeChatId.value
    if (!chatId) return

    queuedByChatId.value = {
      ...queuedByChatId.value,
      [chatId]: [],
    }
  }

  function handleRunQueueItem(id: string) {
    const chat = activeChat.value
    if (!chat || chat.status === 'running' || isStreaming(chat.id)) return

    const currentQueue = queuedByChatId.value[chat.id] ?? []
    const target = currentQueue.find((item) => item.id === id)
    if (!target) return

    queuedByChatId.value = {
      ...queuedByChatId.value,
      [chat.id]: currentQueue.filter((item) => item.id !== id),
    }
    dispatchUserPrompt(chat.id, target.prompt, target.attachments ?? [])
  }

  function handleRunQueue() {
    const chat = activeChat.value
    if (!chat || chat.status === 'running' || isStreaming(chat.id)) return

    const currentQueue = queuedByChatId.value[chat.id] ?? []
    const first = currentQueue[0]
    if (!first) return

    handleRunQueueItem(first.id)
  }

  function handleSend(prompt: string) {
    const content = prompt.trim()
    const chat = activeChat.value
    if (!content || !chat) return

    if (chat.status === 'running' || isStreaming(chat.id)) {
      handleEnqueue(content)
      return
    }

    const attachments = [...draftAttachments.value]
    draftAttachments.value = []
    dispatchUserPrompt(chat.id, content, attachments)
  }

  function handleRegenerate(messageItem: AgentMessage) {
    const chat = activeChat.value
    if (!chat || messageItem.role !== 'assistant') return

    const msgs = messagesByChatId.value[chat.id] ?? []
    const index = msgs.findIndex((item) => item.id === messageItem.id)
    const previousUserMessage = msgs
      .slice(0, index)
      .reverse()
      .find((item) => item.role === 'user')
    const prompt =
      previousUserMessage?.content ?? chat.description ?? chat.title

    setChatStatus(chat.id, 'running')
    void startAgentReply(chat.id, {
      prompt,
      regenerated: true,
      replaceId: messageItem.id,
    })
  }

  function handleContinueGeneration() {
    const chat = activeChat.value
    if (!chat) return

    setChatStatus(chat.id, 'running')
    void startAgentReply(chat.id, {
      prompt: '请继续上一个回答，补充更具体的执行细节与数据支撑。',
      injectUserMessage: true,
    })
  }

  function handleStop() {
    const chatId = activeChatId.value
    if (!isStreaming(chatId)) return

    // 收尾与状态落盘统一由 startAgentReply 处理
    stopStream(chatId)
  }

  onBeforeUnmount(() => {
    mockControllers.forEach((controller) => controller.abort())
    mockControllers.clear()
  })

  return {
    // Static data
    models,
    presets,
    sharePlatforms,
    // Reactive state
    tools,
    chats,
    activeChatId,
    draftAttachments,
    generationConfig,
    messagesByChatId,
    shareModalOpen,
    sharedMessage,
    // Computed
    activeChat,
    activeMessages,
    activeModel,
    activeQueuedTasks,
    shareUrl,
    // Handlers
    handleChatChange,
    handleCreateChat,
    handleDeleteChat,
    handleArchiveChat,
    handlePinChat,
    handleRenameChat,
    handleSelectModel,
    handleToggleTool,
    handleUpdateConfig,
    handleAddAttachments,
    handleRemoveAttachment,
    handleOptimizePrompt,
    handleCopyShare,
    handleCopyMessage,
    handleCopyCode,
    handleShareMessage,
    handleCopyShareLink,
    handleShareToPlatform,
    handleEditMessage,
    handleFeedbackMessage,
    handleDeleteMessage,
    handleClearMessages,
    handleEnqueue,
    handleReorderQueue,
    handleEditQueueItem,
    handleDeleteQueueItem,
    handleClearQueue,
    handleRunQueueItem,
    handleRunQueue,
    handleSend,
    handleRegenerate,
    handleContinueGeneration,
    handleStop,
  }
}
