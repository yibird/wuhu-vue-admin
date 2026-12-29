import wechatIcon from '@/assets/svg/wechat.svg'
import qqIcon from '@/assets/svg/qq.svg'
import qwenLogo from '@/assets/svg/providers/qwen.svg'
import openaiLogo from '@/assets/svg/providers/openai.svg'
import deepseekLogo from '@/assets/svg/providers/deepseek.svg'
import anthropicLogo from '@/assets/svg/providers/anthropic.svg'
import zhipuLogo from '@/assets/svg/providers/zhipu.svg'
import googleLogo from '@/assets/svg/providers/google.svg'
import opencodeLogo from '@/assets/svg/providers/opencode.svg'
import moonshotLogo from '@/assets/svg/providers/moonshot.svg'
import minimaxLogo from '@/assets/svg/providers/minimax.svg'
import xaiLogo from '@/assets/svg/providers/xai.svg'
import doubaoLogo from '@/assets/svg/providers/doubao.svg'
import hunyuanLogo from '@/assets/svg/providers/hunyuan.svg'
import mistralLogo from '@/assets/svg/providers/mistral.svg'
import metaLogo from '@/assets/svg/providers/meta.svg'
import openrouterLogo from '@/assets/svg/providers/openrouter.svg'
import { RENDER_FENCE } from './json-render/fence'
import type {
  AgentMessage,
  AgentModel,
  AgentPreset,
  AgentTool,
  ChatItem,
  SharePlatform,
} from './components/types'
import { createMessage } from './utils'

export function createSharePlatforms(): SharePlatform[] {
  return [
    {
      key: 'wechat',
      label: '微信',
      color: '#07C160',
      iconImage: wechatIcon,
    },
    {
      key: 'qq',
      label: 'QQ',
      color: '#12B7F5',
      iconImage: qqIcon,
    },
    {
      key: 'twitter',
      label: 'X',
      color: '#0F1419',
      icon: 'i-lucide:twitter',
    },
    {
      key: 'facebook',
      label: 'Facebook',
      color: '#1877F2',
      icon: 'i-lucide:facebook',
    },
    {
      key: 'linkedin',
      label: 'LinkedIn',
      color: '#0A66C2',
      icon: 'i-lucide:linkedin',
    },
    {
      key: 'telegram',
      label: 'Telegram',
      color: '#26A5E4',
      icon: 'i-lucide:send',
    },
  ]
}

export function createModels(): AgentModel[] {
  return [
    {
      id: 'qwen3-3b',
      name: 'qwen3-3b',
      type: 'CHAT',
      desc: '轻量对话与任务拆解',
      context: '32K',
      speed: '快',
      providerId: 'qwen',
      provider: 'Qwen',
      providerLogo: qwenLogo,
      favorite: true,
    },
    {
      id: 'qwen3-32b',
      name: 'qwen3-32b',
      type: 'REASON',
      desc: '复杂分析与多步骤规划',
      context: '128K',
      speed: '稳',
      providerId: 'qwen',
      provider: 'Qwen',
      providerLogo: qwenLogo,
      favorite: true,
    },
    {
      id: 'gpt-4.1',
      name: 'gpt-4.1',
      type: 'CHAT',
      desc: '通用写作与代码辅助',
      context: '1M',
      speed: '均衡',
      providerId: 'openai',
      provider: 'OpenAI',
      providerLogo: openaiLogo,
      providerLogoMono: true,
      favorite: true,
    },
    {
      id: 'gpt-4.1-mini-long-context',
      name: 'GPT-4.1 Mini Long Context Preview',
      type: 'CHAT',
      desc: '高性价比长上下文对话',
      context: '1M',
      speed: '快',
      providerId: 'openai',
      provider: 'OpenAI',
      providerLogo: openaiLogo,
      providerLogoMono: true,
    },
    {
      id: 'deepseek-v4-pro',
      name: 'V4 Pro',
      type: 'REASON',
      desc: '深度推理与复杂工程任务',
      context: '128K',
      speed: '稳',
      providerId: 'deepseek',
      provider: 'DeepSeek',
      providerLogo: deepseekLogo,
      favorite: true,
    },
    {
      id: 'deepseek-v4.1-flash',
      name: 'DeepSeek V4.1 Flash Instruct Preview',
      type: 'CHAT',
      desc: '极速响应与代码补全',
      context: '128K',
      speed: '极快',
      providerId: 'deepseek',
      provider: 'DeepSeek',
      providerLogo: deepseekLogo,
    },
    {
      id: 'claude-sonnet-4',
      name: 'Claude Sonnet 4',
      type: 'REASON',
      desc: '均衡的代码与写作推理能力',
      context: '200K',
      speed: '均衡',
      providerId: 'anthropic',
      provider: 'Anthropic',
      providerLogo: anthropicLogo,
      favorite: true,
    },
    {
      id: 'glm-5.3-turbo-reasoning',
      name: 'GLM-5.3-Turbo-Reasoning-Preview',
      type: 'REASON',
      desc: '中文理解与多轮工具调用',
      context: '128K',
      speed: '快',
      providerId: 'zhipu',
      provider: 'Zhipu AI Coding Plan',
      providerLogo: zhipuLogo,
    },
    {
      id: 'gemini-2.5-pro-exp',
      name: 'Gemini 2.5 Pro Experimental',
      type: 'REASON',
      desc: '多模态理解与超长文档分析',
      context: '1M',
      speed: '均衡',
      providerId: 'google',
      provider: 'Google',
      providerLogo: googleLogo,
    },
    {
      id: 'opencode-big-pickle',
      name: 'Big Pickle',
      type: 'CHAT',
      desc: '轻量高速代码对话模型',
      context: '128K',
      speed: '极快',
      providerId: 'opencode',
      provider: 'OpenCode',
      providerLogo: opencodeLogo,
      providerLogoMono: true,
    },
    {
      id: 'opencode-flint-1.1-free',
      name: 'Flint 1.1 Free',
      type: 'CHAT',
      desc: '免费代码生成与日常问答',
      context: '128K',
      speed: '快',
      providerId: 'opencode',
      provider: 'OpenCode',
      providerLogo: opencodeLogo,
      providerLogoMono: true,
    },
    {
      id: 'opencode-hy4.1-flash-free',
      name: 'Hy4.1 Flash Free',
      type: 'CHAT',
      desc: '快速响应与轻量任务处理',
      context: '128K',
      speed: '极快',
      providerId: 'opencode',
      provider: 'OpenCode',
      providerLogo: opencodeLogo,
      providerLogoMono: true,
    },
    {
      id: 'kimi-k2-instruct',
      name: 'Kimi K2 Instruct',
      type: 'REASON',
      desc: '超长上下文理解与 Agent 工具调用',
      context: '256K',
      speed: '快',
      providerId: 'moonshot',
      provider: 'Moonshot',
      providerLogo: moonshotLogo,
      providerLogoMono: true,
    },
    {
      id: 'minimax-m2',
      name: 'MiniMax-M2',
      type: 'REASON',
      desc: '中文写作、代码与多步推理',
      context: '200K',
      speed: '快',
      providerId: 'minimax',
      provider: 'MiniMax',
      providerLogo: minimaxLogo,
    },
    {
      id: 'grok-4-fast-reasoning',
      name: 'Grok 4 Fast Reasoning',
      type: 'REASON',
      desc: '实时检索与高速推理',
      context: '2M',
      speed: '快',
      providerId: 'xai',
      provider: 'xAI',
      providerLogo: xaiLogo,
      providerLogoMono: true,
    },
    {
      id: 'doubao-seed-1.6-thinking',
      name: 'Doubao-Seed-1.6-Thinking',
      type: 'REASON',
      desc: '火山引擎深度思考与多模态理解',
      context: '256K',
      speed: '快',
      providerId: 'doubao',
      provider: '豆包',
      providerLogo: doubaoLogo,
    },
    {
      id: 'hunyuan-t1-latest',
      name: 'Hunyuan T1 Latest',
      type: 'REASON',
      desc: '腾讯混元长文本深度推理',
      context: '128K',
      speed: '稳',
      providerId: 'hunyuan',
      provider: '腾讯混元',
      providerLogo: hunyuanLogo,
    },
    {
      id: 'mistral-medium-3',
      name: 'Mistral Medium 3',
      type: 'CHAT',
      desc: '高效代码与多语言企业对话',
      context: '128K',
      speed: '快',
      providerId: 'mistral',
      provider: 'Mistral',
      providerLogo: mistralLogo,
    },
    {
      id: 'llama-4-maverick-17b',
      name: 'Llama 4 Maverick 17B-128E Instruct',
      type: 'CHAT',
      desc: '开源多模态混合专家模型',
      context: '1M',
      speed: '快',
      providerId: 'meta',
      provider: 'Meta',
      providerLogo: metaLogo,
    },
    {
      id: 'openrouter-auto',
      name: 'OpenRouter Auto',
      type: 'CHAT',
      desc: '按任务与成本自动路由最佳模型',
      context: '200K',
      speed: '均衡',
      providerId: 'openrouter',
      provider: 'OpenRouter',
      providerLogo: openrouterLogo,
      providerLogoMono: true,
    },
  ]
}

export function createPresets(): AgentPreset[] {
  return [
    {
      id: 'data',
      title: '分析业务数据',
      desc: '生成趋势图表、异常归因与交互看板',
      icon: 'i-lucide:chart-no-axes-combined',
      prompt: '请基于近 6 周运营数据分析核心趋势、异常原因，并生成可视化看板。',
    },
    {
      id: 'plan',
      title: '生成执行计划',
      desc: '拆解里程碑、进度与可勾选任务清单',
      icon: 'i-lucide:list-checks',
      prompt: '请围绕 Q4 增长目标拆解可执行计划，标注优先级、里程碑和交付物。',
    },
    {
      id: 'code',
      title: '审查代码变更',
      desc: '扫描风险项、性能瓶颈与修复清单',
      icon: 'i-lucide:code-2',
      prompt:
        '请从性能、状态管理、安全边界角度审查本次前端变更并给出修复方案。',
    },
    {
      id: 'meeting',
      title: '整理会议纪要',
      desc: '提炼决策结论、待办负责人与时间节点',
      icon: 'i-lucide:clipboard-check',
      prompt: '请把产品周会内容整理成结构化纪要、决策事项与可跟踪待办清单。',
    },
  ]
}

export function createInitialTools(): AgentTool[] {
  return [
    {
      key: 'search',
      label: '联网搜索',
      icon: 'i-lucide:search',
      enabled: true,
      desc: '补充实时资料和来源线索',
    },
    {
      key: 'code',
      label: '代码执行',
      icon: 'i-lucide:terminal',
      enabled: false,
      desc: '模拟运行脚本或分析代码片段',
    },
    {
      key: 'document',
      label: '文档解析',
      icon: 'i-lucide:file-text',
      enabled: true,
      desc: '读取附件并提炼结构化信息',
    },
    {
      key: 'vision',
      label: '图片理解',
      icon: 'i-lucide:image',
      enabled: false,
      desc: '分析截图、设计稿和图片素材',
    },
  ]
}

export function createInitialChats(): ChatItem[] {
  return [
    {
      id: '1',
      title: '数据分析助手',
      description: 'Q3 经营指标诊断、渠道对比与优化行动清单。',
      createTime: '今天 09:42',
      updateTime: '今天 09:45',
      tag: '分析',
      status: 'ready',
      messages: 4,
      pinned: true,
    },
    {
      id: '2',
      title: '代码审查 Agent',
      description: '检查变更风险、性能热点与测试覆盖缺口。',
      createTime: '昨天 18:20',
      updateTime: '昨天 18:21',
      tag: '研发',
      status: 'ready',
      messages: 2,
    },
    {
      id: '3',
      title: '活动方案策划',
      description: '沉默用户召回策略、预算分配与执行清单。',
      createTime: '周一 14:05',
      updateTime: '周一 14:06',
      tag: '营销',
      status: 'paused',
      messages: 2,
    },
  ]
}

function wrapRenderSpec(spec: Record<string, unknown>): string {
  return `\`\`\`${RENDER_FENCE}\n${JSON.stringify(spec)}\n\`\`\``
}

const DATA_DASHBOARD_SPEC = wrapRenderSpec({
  root: 'dashboard-card',
  state: { activeTab: 'trend' },
  elements: {
    'dashboard-card': {
      type: 'Card',
      props: {
        title: 'Q3 核心运营增长看板',
        subtitle: '统计周期：W1 – W6 · 支持切换视图维度与图表形态',
        badge: '实时分析',
      },
      children: [
        'kpi-grid',
        'view-tabs',
        'trend-panel',
        'channel-panel',
        'insight-alert',
        'action-bar',
      ],
    },
    'kpi-grid': {
      type: 'Grid',
      props: { columns: 4, gap: 10 },
      children: ['stat-gmv', 'stat-dau', 'stat-cvr', 'stat-arpu'],
    },
    'stat-gmv': {
      type: 'Stat',
      props: {
        label: '周成交额 GMV',
        value: 1486200,
        formatter: 'currency',
        trend: '+18.4%',
      },
      children: [],
    },
    'stat-dau': {
      type: 'Stat',
      props: {
        label: '活跃用户 DAU',
        value: 46820,
        formatter: 'number',
        trend: '+11.2%',
      },
      children: [],
    },
    'stat-cvr': {
      type: 'Stat',
      props: {
        label: '支付转化率',
        value: 4.86,
        formatter: 'percent',
        trend: '-0.34%',
      },
      children: [],
    },
    'stat-arpu': {
      type: 'Stat',
      props: {
        label: '客单价 ARPU',
        value: 317,
        formatter: 'currency',
        trend: '+6.1%',
      },
      children: [],
    },
    'view-tabs': {
      type: 'Tabs',
      props: {
        value: { $bindState: '/activeTab' },
        options: [
          { label: '增长趋势', value: 'trend' },
          { label: '渠道拆解', value: 'channel' },
        ],
      },
      children: [],
    },
    'trend-panel': {
      type: 'Chart',
      visible: { $state: '/activeTab', eq: 'trend' },
      props: {
        type: 'area',
        title: '近 6 周 GMV 趋势（万元）',
        height: 240,
        switchable: true,
        rows: [
          { label: 'W1', value: 98 },
          { label: 'W2', value: 112 },
          { label: 'W3', value: 121 },
          { label: 'W4', value: 115 },
          { label: 'W5', value: 136 },
          { label: 'W6', value: 149 },
        ],
      },
      children: [],
    },
    'channel-panel': {
      type: 'Table',
      visible: { $state: '/activeTab', eq: 'channel' },
      props: {
        columns: ['获客渠道', '周活贡献', '付费转化率', 'ROI', '健康度'],
        rows: [
          ['自然搜索 SEO', '16,420', '5.8%', '4.6x', '优秀'],
          ['企微私域复购', '12,180', '7.2%', '6.1x', '优秀'],
          ['信息流投放', '11,340', '2.9%', '1.7x', '待优化'],
          ['生态合作导流', '6,880', '4.3%', '3.2x', '稳定'],
        ],
      },
      children: [],
    },
    'insight-alert': {
      type: 'Alert',
      props: {
        tone: 'warning',
        title: '异常波动定位：信息流落地页转化回落 0.34%',
        description:
          'W4 起移动端新客在结算确认页流失率上升 9.2%，主要集中在首单券自动核销延迟。',
      },
      children: [],
    },
    'action-bar': {
      type: 'Stack',
      props: { direction: 'row', gap: 8, wrap: true },
      children: ['btn-drill', 'btn-plan'],
    },
    'btn-drill': {
      type: 'Button',
      props: { label: '下钻信息流流失漏斗', variant: 'primary' },
      on: {
        press: {
          action: 'ask',
          params: {
            prompt:
              '请进一步下钻信息流投放渠道在结算页流失的漏斗环节和修复建议。',
          },
        },
      },
      children: [],
    },
    'btn-plan': {
      type: 'Button',
      props: { label: '生成下周优化排期', variant: 'default' },
      on: {
        press: {
          action: 'ask',
          params: {
            prompt:
              '请基于上述异常结论，输出下周可执行的优化排期与责任人清单。',
          },
        },
      },
      children: [],
    },
  },
})

const ACTION_PLAN_SPEC = wrapRenderSpec({
  root: 'plan-card',
  elements: {
    'plan-card': {
      type: 'Card',
      props: {
        title: '转化率修复与复盘执行板',
        subtitle: '点击清单项即可实时勾选更新进度',
        badge: '可交互',
      },
      children: ['progress-grid', 'checklist-main'],
    },
    'progress-grid': {
      type: 'Grid',
      props: { columns: 2, gap: 12 },
      children: ['prog-1', 'prog-2'],
    },
    'prog-1': {
      type: 'Progress',
      props: {
        label: '结算链路耗时优化（目标 < 600ms）',
        value: 72,
        tone: 'primary',
        hint: '已完成接口合并，待灰度发布',
      },
      children: [],
    },
    'prog-2': {
      type: 'Progress',
      props: {
        label: '信息流素材 A/B 实验覆盖率',
        value: 45,
        tone: 'success',
        hint: '3 组核心落地页已上线观察',
      },
      children: [],
    },
    'checklist-main': {
      type: 'Checklist',
      props: {
        title: '本周行动清单',
        items: [
          {
            id: 't1',
            title: '修复移动端首单券自动核销竞态，减少 1.2s 等待',
            meta: '负责人：前端交易组 · 截止：周三 18:00',
            priority: 'high',
            checked: true,
          },
          {
            id: 't2',
            title: '在信息流落地页增加权益直达浮层并做 50% 分流实验',
            meta: '负责人：增长运营 · 截止：周四 12:00',
            priority: 'high',
            checked: false,
          },
          {
            id: 't3',
            title: '补充支付失败原因埋点并接入实时告警看板',
            meta: '负责人：数据平台组 · 截止：周五 16:00',
            priority: 'medium',
            checked: false,
          },
        ],
      },
      children: [],
    },
  },
})

const CODE_REVIEW_SPEC = wrapRenderSpec({
  root: 'review-card',
  elements: {
    'review-card': {
      type: 'Card',
      props: {
        title: '代码变更健康度评估',
        subtitle: '扫描范围：14 个文件 · 386 行新增',
        badge: '3 项需关注',
      },
      children: ['review-stats', 'review-alert', 'review-checklist'],
    },
    'review-stats': {
      type: 'Grid',
      props: { columns: 3, gap: 10 },
      children: ['r-high', 'r-med', 'r-cov'],
    },
    'r-high': {
      type: 'Stat',
      props: { label: '阻塞风险', value: 1, trend: '需优先修复' },
      children: [],
    },
    'r-med': {
      type: 'Stat',
      props: { label: '性能建议', value: 2, trend: '建议优化' },
      children: [],
    },
    'r-cov': {
      type: 'Stat',
      props: {
        label: '核心路径单测',
        value: 84,
        formatter: 'percent',
        trend: '+6.0%',
      },
      children: [],
    },
    'review-alert': {
      type: 'Alert',
      props: {
        tone: 'danger',
        title: '异步 Watch 缺少过期请求取消机制',
        description:
          '快速切换筛选条件时，旧请求返回可能覆盖新结果，建议通过 AbortController 清理。',
      },
      children: [],
    },
    'review-checklist': {
      type: 'Checklist',
      props: {
        title: '合并前检查清单',
        items: [
          {
            id: 'c1',
            title: '在 watch onCleanup 中中断上一次未完成请求',
            meta: 'src/hooks/useSearch.ts · 防止竞态覆盖',
            priority: 'high',
            checked: false,
          },
          {
            id: 'c2',
            title: '将大列表源数据由 ref 改为 shallowRef 降低代理开销',
            meta: 'src/views/table/index.vue · 减少深层响应式追踪',
            priority: 'medium',
            checked: true,
          },
          {
            id: 'c3',
            title: '补充边界条件单测并运行 pnpm typecheck && pnpm lint',
            meta: 'CI 门禁必选检查项',
            priority: 'medium',
            checked: false,
          },
        ],
      },
      children: [],
    },
  },
})

const CAMPAIGN_SPEC = wrapRenderSpec({
  root: 'campaign-card',
  elements: {
    'campaign-card': {
      type: 'Card',
      props: {
        title: '新用户召回预算与触达分布',
        subtitle: '目标：7 日召回率提升至 16% · 总预算 ¥120,000',
        badge: '策略草案',
      },
      children: ['campaign-chart', 'campaign-table'],
    },
    'campaign-chart': {
      type: 'Chart',
      props: {
        type: 'pie',
        title: '各渠道预算分配占比（千元）',
        height: 230,
        switchable: true,
        rows: [
          { label: '企微专属券', value: 45 },
          { label: '站内 Push', value: 28 },
          { label: '短信精准触达', value: 27 },
          { label: '裂变老带新', value: 20 },
        ],
      },
      children: [],
    },
    'campaign-table': {
      type: 'Table',
      props: {
        columns: ['用户分层', '沉默天数', '触达权益', '预期转化'],
        rows: [
          ['高潜未首购', '3 – 7 天', '满 99 减 30 限时券', '18.5%'],
          ['轻度沉默客', '15 – 30 天', '免邮 + 积分双倍', '12.4%'],
          ['深度流失客', '> 30 天', '无门槛体验礼', '6.2%'],
        ],
      },
      children: [],
    },
  },
})

export function createInitialMessagesByChatId(): Record<
  string,
  AgentMessage[]
> {
  return {
    1: [
      createMessage(
        'user',
        '请帮我诊断近 6 周的核心运营数据，定位异常波动并给出可视化看板。',
        '今天 09:42'
      ),
      createMessage(
        'assistant',
        [
          '## 核心诊断结论',
          '',
          '近 6 周整体营收保持 **+18.4%** 的稳健增长，W6 单周 GMV 达到 **¥1,486,200**；但支付转化率微降 **0.34%**，主要受信息流新客在移动端结算页的核销延迟拖累。',
          '',
          '> 建议优先切换下方看板中的 **「增长趋势 / 渠道拆解」** 标签，并可实时切换图表形态查看明细。',
          '',
          DATA_DASHBOARD_SPEC,
        ].join('\n'),
        '今天 09:43',
        {
          model: 'qwen3-32b',
          tools: ['联网搜索', '文档解析'],
          thinking: {
            summary: '已完成多维归因分析与看板生成',
            duration: '1.6s',
            steps: [
              '对齐核心指标口径：GMV、DAU、支付转化率与客单价按自然周（W1–W6）聚合。',
              '执行同比与环比波动检测，定位 W4 起信息流渠道转化回落 0.34%。',
              '构建交互式生成式视图：包含 4 项核心 KPI、可切换趋势/渠道视图及异常预警。',
            ],
          },
          toolCalls: [
            {
              id: 'tc-1',
              label: '文档解析',
              icon: 'i-lucide:file-text',
              status: 'done',
              detail: '提取 W1–W6 经营报表',
              duration: '0.4s',
            },
            {
              id: 'tc-2',
              label: '联网搜索',
              icon: 'i-lucide:search',
              status: 'done',
              detail: '对标同类 SaaS 转化基线',
              duration: '0.5s',
            },
            {
              id: 'tc-3',
              label: '视图引擎',
              icon: 'i-lucide:layout-dashboard',
              status: 'done',
              detail: '渲染交互式经营看板',
              duration: '0.3s',
            },
          ],
        }
      ),
      createMessage(
        'user',
        '很好，请把上述异常的修复动作拆成一份可跟踪的执行清单。',
        '今天 09:44'
      ),
      createMessage(
        'assistant',
        [
          '已按 **影响面 × 落地周期** 拆解为本周可执行的 3 项关键任务，你可以直接在下方清单中勾选追踪完成度：',
          '',
          '- **P0 止损**：优先修复移动端首单券自动核销竞态，预计可挽回 **+0.25%** 支付转化。',
          '- **P0 提效**：信息流落地页上线权益直达浮层，缩短新客首屏决策路径。',
          '- **P1 兜底**：补齐支付失败原因埋点，建立分钟级转化跌落告警。',
          '',
          ACTION_PLAN_SPEC,
        ].join('\n'),
        '今天 09:45',
        {
          model: 'qwen3-32b',
          tools: ['文档解析'],
          thinking: {
            summary: '已生成分优先级执行计划与进度板',
            duration: '1.1s',
            steps: [
              '结合前序诊断结论，将转化流失归因为性能竞态与承接体验两类问题。',
              '按 RACI 原则匹配负责团队与本周交付节点，生成可勾选进度看板。',
            ],
          },
          toolCalls: [
            {
              id: 'tc-4',
              label: '任务拆解',
              icon: 'i-lucide:list-checks',
              status: 'done',
              detail: '生成 3 项可追踪行动项',
              duration: '0.3s',
            },
          ],
          followUps: [
            '对比近 30 天各渠道留存曲线',
            '生成发给管理层的周报一页摘要',
            '审查前端结算页代码风险',
          ],
        }
      ),
    ],
    2: [
      createMessage(
        'user',
        '帮我检查这次页面改动的风险与性能隐患。',
        '昨天 18:20'
      ),
      createMessage(
        'assistant',
        [
          '### 审查摘要',
          '',
          '本次改动整体结构清晰，但发现 **1 项高风险竞态问题** 与 **2 项响应式性能优化点**。建议在合并前优先修复异步 `watch` 的过期请求取消逻辑：',
          '',
          '```ts',
          'watch(keyword, (value, _prev, onCleanup) => {',
          '  const controller = new AbortController()',
          '  onCleanup(() => controller.abort())',
          '  void fetchList(value, { signal: controller.signal })',
          '})',
          '```',
          '',
          CODE_REVIEW_SPEC,
        ].join('\n'),
        '昨天 18:21',
        {
          model: 'qwen3-32b',
          tools: ['代码执行'],
          thinking: {
            summary: '已完成静态审查与性能扫描',
            duration: '1.4s',
            steps: [
              '扫描 14 个变更文件的响应式依赖、异步生命周期与事件监听清理。',
              '定位 `useSearch.ts` 中缺少 `AbortController` 的并发覆写风险。',
            ],
          },
          toolCalls: [
            {
              id: 'tc-cr-1',
              label: '代码分析',
              icon: 'i-lucide:terminal',
              status: 'done',
              detail: '检查 14 个变更文件',
              duration: '0.6s',
            },
          ],
          followUps: ['生成对应的 Vitest 单元测试', '输出完整的重构 Patch'],
        }
      ),
    ],
    3: [
      createMessage(
        'user',
        '为新用户召回活动做一个分层投放与预算方案。',
        '周一 14:05'
      ),
      createMessage(
        'assistant',
        [
          '方案按 **沉默时长 × 历史意愿** 划分为三层人群，结合企微私域与站内 Push 形成梯度触达，避免一刀切发券稀释利润：',
          '',
          CAMPAIGN_SPEC,
        ].join('\n'),
        '周一 14:06',
        {
          model: 'gpt-4.1',
          tools: ['联网搜索'],
          thinking: {
            summary: '已完成人群分层与预算测算',
            duration: '1.3s',
            steps: [
              '按 3–7 天、15–30 天、30 天以上划分沉默梯度并匹配差异化权益。',
              '结合历史渠道 ROI 生成预算占比饼图与转化预估表。',
            ],
          },
          followUps: ['补充各分层的推送文案模板', '拆解活动上线前倒排清单'],
        }
      ),
    ],
  }
}
