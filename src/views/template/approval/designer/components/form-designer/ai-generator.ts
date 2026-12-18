import { cloneDeep } from 'es-toolkit/object/cloneDeep'
import { resolveLlmConfig, streamChatCompletion } from '@/apis/ai'
import type {
  ApprovalFormFieldType,
  ApprovalFormSchema,
  FormGridSpan,
  FormLinkageRule,
  FormNodeSchema,
} from '@/components/approval-designer'
import {
  FORM_SCHEMA_URI,
  FORM_SCHEMA_VERSION,
} from '@/components/approval-designer'
import { createFormNodeId, getWidgetDefinition } from './registry'
import {
  collectAllNodes,
  createDefaultFormConfig,
  generateUniqueFieldName,
  normalizeFormConfig,
  normalizeFormNode,
  validateFormSchema,
} from './schema'
import { FORM_TEMPLATE_PRESETS } from './templates'

/**
 * AI 生成引擎模式
 */
export type AiFormEngineMode = 'auto' | 'local'

/**
 * AI 生成结果应用方式
 */
export type AiFormApplyMode = 'replace' | 'append'

/**
 * AI 生成选项
 */
export interface AiFormGenerateOptions {
  /**
   * @desc 用户自然语言需求描述
   */
  prompt: string
  /**
   * @desc 引擎模式（auto 优先调用 LLM 网关，失败时无缝回退本地语义引擎）
   */
  mode: AiFormEngineMode
  /**
   * @desc 当前表单 Schema（用于增量追加/上下文参考）
   */
  currentSchema: ApprovalFormSchema
  /**
   * @desc 取消信号
   */
  signal?: AbortSignal
  /**
   * @desc 流式文本增量回调
   */
  onProgress?: (statusText: string) => void
}

/**
 * AI 生成方案结果
 */
export interface AiFormGenerateResult {
  /**
   * @desc 方案 ID
   */
  id: string
  /**
   * @desc 方案标题
   */
  title: string
  /**
   * @desc 生成摘要说明
   */
  summary: string
  /**
   * @desc 实际执行的引擎来源
   */
  engine: 'llm' | 'local'
  /**
   * @desc 当自动回退到本地引擎时的原因说明
   */
  fallbackNote?: string
  /**
   * @desc 关键亮点标签
   */
  highlights: string[]
  /**
   * @desc 通过校验的完整表单 Schema
   */
  schema: ApprovalFormSchema
}

/**
 * AI 快捷提示词建议
 */
export interface AiFormPromptSuggestion {
  /**
   * @desc 唯一 ID
   */
  id: string
  /**
   * @desc 卡片标题
   */
  title: string
  /**
   * @desc 图标名
   */
  icon: string
  /**
   * @desc 完整示例提示词
   */
  prompt: string
}

export const AI_FORM_SUGGESTIONS: readonly AiFormPromptSuggestion[] = [
  {
    id: 'ai-expense',
    title: '费用报销（含明细表与联动）',
    icon: 'i-lucide:receipt-text',
    prompt:
      '设计一个企业费用报销审批表单，两列布局：包含申请人、部门、报销类型、报销总金额、费用明细表（日期/事由/金额）、电子发票上传；当报销金额大于等于 5000 时显示并必填大额预算说明。',
  },
  {
    id: 'ai-purchase',
    title: 'IT 设备采购申请',
    icon: 'i-lucide:laptop',
    prompt:
      '设计一个 IT 设备采购申请表单，包含需求部门、设备类型（笔记本/显示器/服务器/配件）、期望交付日期、采购预算金额、采购物资明细表、是否紧急开关、报价单附件和采购理由。',
  },
  {
    id: 'ai-refund',
    title: '客户退款审批单',
    icon: 'i-lucide:rotate-ccw',
    prompt:
      '生成客户退款审批单：包含订单编号、客户名称、联系电话、退款金额、退款方式（原路退回/银行转账）、退款原因、截图凭证上传，退款金额大于 10000 时必填风险复核说明。',
  },
  {
    id: 'ai-onboarding',
    title: '员工入职信息表',
    icon: 'i-lucide:user-plus',
    prompt:
      '设计员工入职审批表，分组展示基本信息与入职配置：姓名、手机号、电子邮箱、身份证号、入职部门、入职日期、直属导师、是否需要开通 VPN 和办公电脑配置偏好。',
  },
  {
    id: 'ai-project',
    title: '活动 / 项目预算立项',
    icon: 'i-lucide:rocket',
    prompt:
      '生成一个市场活动立项审批表单，包含活动名称、负责人、活动起止日期、预计参与人数、总预算金额、费用拆解明细表、预期 ROI 评分与策划方案附件。',
  },
]

const SYSTEM_PROMPT = `你是一个企业级低代码表单架构师。请根据用户需求输出合法、可直接渲染的 JSON 格式表单 Schema（不要输出任何 markdown 解释，只输出一个 JSON 对象）。

JSON 结构规范：
{
  "title": "表单标题",
  "summary": "简短设计说明",
  "schema": {
    "$schema": "${FORM_SCHEMA_URI}",
    "version": "${FORM_SCHEMA_VERSION}",
    "config": {
      "layout": "horizontal" | "vertical",
      "labelWidth": 104,
      "labelAlign": "right" | "left",
      "size": "middle",
      "gutter": 16,
      "colon": true,
      "submitText": "提交审批"
    },
    "fields": [
      {
        "id": "唯一英文ID",
        "name": "英文小驼峰字段键（divider/alert/section 省略）",
        "type": "text | textarea | number | money | select | radio | checkbox | cascader | date | datetime | dateRange | time | switch | slider | rate | color | uploadFile | uploadImage | user | department | section | subform | divider | alert",
        "label": "中文标题",
        "description": "可选提示说明",
        "layout": { "span": 12 | 24 | 8 },
        "componentProps": {
          "placeholder": "...",
          "allowClear": true,
          "options": [{ "label": "展示名", "value": "english_code" }]
        },
        "validation": { "required": true, "preset": "email | phone | url | idcard | creditCode" },
        "state": { "hidden": false, "disabled": false },
        "children": []
      }
    ],
    "rules": [
      {
        "id": "rule_1",
        "name": "规则名称",
        "enabled": true,
        "when": {
          "logic": "and",
          "conditions": [{ "field": "字段name", "operator": "eq|neq|gt|gte|lt|lte|contains|empty|notEmpty", "value": "值" }]
        },
        "actions": [{ "targetId": "目标节点id", "effect": "show|hide|require|optional|disable|enable" }]
      }
    ]
  }
}

要求：
1. 字段 name 必须唯一、语义化英文小驼峰。
2. 合理使用 24 栅格（span: 12 为两列，span: 24 为整行，textarea/upload/subform/section/alert 默认 span: 24）。
3. 涉及清单/明细/表格条目时使用 subform（其 children 仅限 text/number/money/select/date/datetime/time/switch/user/department）。
4. 若描述中提到条件显隐/条件必填，请配置准确的 rules 并将被动显示的目标节点 state.hidden 设为 true。`

/**
 * 从 LLM 文本中提取 JSON 字符串
 */
function extractJsonBlock(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced?.[1]) return fenced[1].trim()
  const firstBrace = raw.indexOf('{')
  const lastBrace = raw.lastIndexOf('}')
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return raw.slice(firstBrace, lastBrace + 1)
  }
  return raw.trim()
}

/**
 * 对 LLM 或本地生成的 Schema 进行归一化与强健性修复
 */
function sanitizeGeneratedSchema(raw: unknown): ApprovalFormSchema {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<
    string,
    unknown
  >
  const rawFields = Array.isArray(obj.fields) ? obj.fields : []
  const usedIds = new Set<string>()
  const usedTopNames = new Set<string>()

  const fixNode = (
    item: unknown,
    index: number,
    inSubform: boolean,
    subNames?: Set<string>
  ): FormNodeSchema => {
    const node = normalizeFormNode(item, index)
    let id = node.id
    while (usedIds.has(id)) {
      id = createFormNodeId(node.type)
    }
    usedIds.add(id)
    node.id = id

    const def = getWidgetDefinition(node.type)
    if (def.capabilities.hasDataBinding && node.name) {
      const scope = inSubform ? (subNames ?? new Set<string>()) : usedTopNames
      let candidate = node.name
      let seq = 1
      while (scope.has(candidate)) {
        candidate = `${node.name}_${seq++}`
      }
      scope.add(candidate)
      node.name = candidate
    }

    if (node.children?.length) {
      const childSubNames =
        node.type === 'subform' ? new Set<string>() : subNames
      node.children = node.children.map((child, idx) =>
        fixNode(child, idx, node.type === 'subform', childSubNames)
      )
    }
    return node
  }

  const fields = rawFields.map((item, idx) => fixNode(item, idx, false))
  const validNodeIds = new Set(collectAllNodes(fields).map((n) => n.id))
  const rawRules = Array.isArray(obj.rules)
    ? (obj.rules as FormLinkageRule[])
    : []
  const rules: FormLinkageRule[] = rawRules
    .filter(
      (rule) =>
        rule &&
        typeof rule === 'object' &&
        Array.isArray(rule.when?.conditions) &&
        Array.isArray(rule.actions)
    )
    .map((rule, idx) => ({
      id: rule.id || `rule_${idx + 1}`,
      name: rule.name || `联动规则 ${idx + 1}`,
      enabled: rule.enabled !== false,
      when: {
        logic: rule.when.logic === 'or' ? ('or' as const) : ('and' as const),
        conditions: rule.when.conditions.filter((c) => Boolean(c.field)),
      },
      actions: rule.actions.filter((a) => validNodeIds.has(a.targetId)),
    }))
    .filter((r) => r.when.conditions.length > 0 && r.actions.length > 0)

  return {
    $schema: FORM_SCHEMA_URI,
    version: FORM_SCHEMA_VERSION,
    config: normalizeFormConfig(obj.config),
    fields,
    rules,
  }
}

/* ==================== 智能本地语义生成引擎 ==================== */

interface LocalBlueprint {
  id: string
  title: string
  keywords: RegExp[]
  build: () => ApprovalFormSchema
}

function createRefundSchema(): ApprovalFormSchema {
  return {
    $schema: FORM_SCHEMA_URI,
    version: FORM_SCHEMA_VERSION,
    config: { ...createDefaultFormConfig(), submitText: '提交退款申请' },
    fields: [
      {
        id: 'ai_rf_order',
        name: 'orderNo',
        type: 'text',
        label: '订单编号',
        layout: { span: 12 },
        componentProps: { placeholder: '请输入关联订单号', allowClear: true },
        validation: { required: true },
      },
      {
        id: 'ai_rf_customer',
        name: 'customerName',
        type: 'text',
        label: '客户名称',
        layout: { span: 12 },
        componentProps: {
          placeholder: '请输入客户姓名或企业名称',
          allowClear: true,
        },
        validation: { required: true },
      },
      {
        id: 'ai_rf_phone',
        name: 'contactPhone',
        type: 'text',
        label: '联系电话',
        layout: { span: 12 },
        componentProps: { placeholder: '请输入 11 位手机号', allowClear: true },
        validation: { required: true, preset: 'phone' },
      },
      {
        id: 'ai_rf_amount',
        name: 'refundAmount',
        type: 'money',
        label: '退款金额',
        layout: { span: 12 },
        componentProps: {
          placeholder: '请输入退款金额',
          currency: '¥',
          precision: 2,
        },
        validation: { required: true, min: 0.01 },
      },
      {
        id: 'ai_rf_method',
        name: 'refundMethod',
        type: 'radio',
        label: '退款方式',
        layout: { span: 24 },
        componentProps: {
          options: [
            { label: '原路退回', value: 'original' },
            { label: '银行对公转账', value: 'bank_transfer' },
            { label: '账户余额冲抵', value: 'balance' },
          ],
        },
        defaultValue: 'original',
        validation: { required: true },
      },
      {
        id: 'ai_rf_reason',
        name: 'refundReason',
        type: 'textarea',
        label: '退款原因',
        layout: { span: 24 },
        componentProps: {
          placeholder: '请详细说明客户申请退款的原因',
          rows: 3,
          showCount: true,
        },
        validation: { required: true, maxLength: 300 },
      },
      {
        id: 'ai_rf_risk',
        name: 'riskReviewNote',
        type: 'textarea',
        label: '大额风险复核说明',
        description: '退款金额超过 10,000 元时自动展示并要求填写',
        layout: { span: 24 },
        componentProps: { placeholder: '请填写财务与客服核查记录', rows: 3 },
        validation: { required: false },
        state: { hidden: true },
      },
      {
        id: 'ai_rf_proof',
        name: 'refundProof',
        type: 'uploadImage',
        label: '凭证截图',
        layout: { span: 24 },
        componentProps: { accept: 'image/*', maxCount: 6, maxSizeMB: 10 },
      },
    ],
    rules: [
      {
        id: 'rule_rf_large',
        name: '退款金额 > 10000 必填风险复核说明',
        enabled: true,
        when: {
          logic: 'and',
          conditions: [
            { field: 'refundAmount', operator: 'gt', value: '10000' },
          ],
        },
        actions: [
          { targetId: 'ai_rf_risk', effect: 'show' },
          { targetId: 'ai_rf_risk', effect: 'require' },
        ],
      },
    ],
  }
}

function createOnboardingSchema(): ApprovalFormSchema {
  return {
    $schema: FORM_SCHEMA_URI,
    version: FORM_SCHEMA_VERSION,
    config: { ...createDefaultFormConfig(), submitText: '提交入职审批' },
    fields: [
      {
        id: 'ai_ob_basic',
        type: 'section',
        label: '员工基本信息',
        layout: { span: 24 },
        componentProps: { bordered: true },
        children: [
          {
            id: 'ai_ob_name',
            name: 'employeeName',
            type: 'text',
            label: '员工姓名',
            layout: { span: 12 },
            componentProps: { placeholder: '请输入姓名', allowClear: true },
            validation: { required: true },
          },
          {
            id: 'ai_ob_phone',
            name: 'mobile',
            type: 'text',
            label: '手机号码',
            layout: { span: 12 },
            componentProps: {
              placeholder: '请输入 11 位手机号',
              allowClear: true,
            },
            validation: { required: true, preset: 'phone' },
          },
          {
            id: 'ai_ob_email',
            name: 'email',
            type: 'text',
            label: '个人邮箱',
            layout: { span: 12 },
            componentProps: {
              placeholder: '用于发送 Offer 与入职指引',
              allowClear: true,
            },
            validation: { required: true, preset: 'email' },
          },
          {
            id: 'ai_ob_idcard',
            name: 'idCard',
            type: 'text',
            label: '身份证号',
            layout: { span: 12 },
            componentProps: {
              placeholder: '请输入 18 位身份证号',
              allowClear: true,
            },
            validation: { required: true, preset: 'idcard' },
          },
        ],
      },
      {
        id: 'ai_ob_work',
        type: 'section',
        label: '入职岗位与资源配置',
        layout: { span: 24 },
        componentProps: { bordered: true },
        children: [
          {
            id: 'ai_ob_dept',
            name: 'department',
            type: 'department',
            label: '入职部门',
            layout: { span: 12 },
            componentProps: { placeholder: '请选择部门', allowClear: true },
            validation: { required: true },
          },
          {
            id: 'ai_ob_date',
            name: 'joinDate',
            type: 'date',
            label: '报到日期',
            layout: { span: 12 },
            componentProps: {
              format: 'YYYY-MM-DD',
              placeholder: '选择入职日期',
            },
            validation: { required: true },
          },
          {
            id: 'ai_ob_mentor',
            name: 'mentor',
            type: 'user',
            label: '直属导师',
            layout: { span: 12 },
            componentProps: { placeholder: '请选择入职导师', allowClear: true },
            validation: { required: true },
          },
          {
            id: 'ai_ob_vpn',
            name: 'needVpn',
            type: 'switch',
            label: '开通 VPN 权限',
            layout: { span: 12 },
            componentProps: {
              checkedChildren: '开通',
              unCheckedChildren: '暂不',
            },
            defaultValue: true,
          },
          {
            id: 'ai_ob_laptop',
            name: 'devicePreference',
            type: 'radio',
            label: '办公电脑偏好',
            layout: { span: 24 },
            componentProps: {
              options: [
                { label: 'MacBook Pro', value: 'macbook' },
                { label: 'ThinkPad (Windows)', value: 'windows' },
                { label: '自带设备补贴', value: 'byod' },
              ],
            },
            defaultValue: 'macbook',
          },
        ],
      },
    ],
    rules: [],
  }
}

function createProjectBudgetSchema(): ApprovalFormSchema {
  return {
    $schema: FORM_SCHEMA_URI,
    version: FORM_SCHEMA_VERSION,
    config: { ...createDefaultFormConfig(), submitText: '提交立项审批' },
    fields: [
      {
        id: 'ai_pj_name',
        name: 'projectName',
        type: 'text',
        label: '活动 / 项目名称',
        layout: { span: 12 },
        componentProps: { placeholder: '请输入立项名称', allowClear: true },
        validation: { required: true },
      },
      {
        id: 'ai_pj_owner',
        name: 'owner',
        type: 'user',
        label: '项目负责人',
        layout: { span: 12 },
        componentProps: { placeholder: '请选择负责人', allowClear: true },
        validation: { required: true },
      },
      {
        id: 'ai_pj_range',
        name: 'scheduleRange',
        type: 'dateRange',
        label: '起止周期',
        layout: { span: 12 },
        componentProps: { format: 'YYYY-MM-DD' },
        validation: { required: true },
      },
      {
        id: 'ai_pj_people',
        name: 'expectedParticipants',
        type: 'number',
        label: '预计参与人数',
        layout: { span: 12 },
        componentProps: { step: 10, precision: 0 },
        validation: { required: true, min: 1 },
      },
      {
        id: 'ai_pj_budget',
        name: 'amount',
        type: 'money',
        label: '总预算金额',
        layout: { span: 12 },
        componentProps: { currency: '¥', precision: 2 },
        validation: { required: true, min: 0 },
      },
      {
        id: 'ai_pj_roi',
        name: 'roiRating',
        type: 'rate',
        label: '预期 ROI 评级',
        layout: { span: 12 },
        componentProps: { count: 5, allowHalf: true },
        defaultValue: 4,
      },
      {
        id: 'ai_pj_items',
        name: 'budgetItems',
        type: 'subform',
        label: '费用拆解明细',
        layout: { span: 24 },
        componentProps: {
          addText: '添加预算项',
          maxRows: 30,
          showSummary: true,
        },
        children: [
          {
            id: 'ai_pj_col_title',
            name: 'itemTitle',
            type: 'text',
            label: '预算科目',
            layout: { span: 12 },
            componentProps: { placeholder: '如：场地租赁 / 媒体投放' },
            validation: { required: true },
          },
          {
            id: 'ai_pj_col_cost',
            name: 'itemBudget',
            type: 'money',
            label: '预算金额',
            layout: { span: 12 },
            componentProps: { currency: '¥', precision: 2, showSummary: true },
            validation: { required: true, min: 0 },
          },
        ],
      },
      {
        id: 'ai_pj_doc',
        name: 'proposalFile',
        type: 'uploadFile',
        label: '立项策划方案',
        layout: { span: 24 },
        componentProps: {
          accept: '.pdf,.ppt,.pptx,.doc,.docx',
          maxCount: 5,
          maxSizeMB: 30,
        },
        validation: { required: true },
      },
    ],
    rules: [],
  }
}

function createItResourceSchema(): ApprovalFormSchema {
  return {
    $schema: FORM_SCHEMA_URI,
    version: FORM_SCHEMA_VERSION,
    config: { ...createDefaultFormConfig(), submitText: '提交 IT 申请' },
    fields: [
      {
        id: 'ai_it_dept',
        name: 'department',
        type: 'department',
        label: '需求部门',
        layout: { span: 12 },
        componentProps: { placeholder: '请选择需求部门', allowClear: true },
        validation: { required: true },
      },
      {
        id: 'ai_it_type',
        name: 'deviceType',
        type: 'select',
        label: '设备 / 资源类型',
        layout: { span: 12 },
        componentProps: {
          placeholder: '请选择设备或资源类型',
          allowClear: true,
          options: [
            { label: '笔记本电脑', value: 'laptop' },
            { label: '显示器', value: 'monitor' },
            { label: '云服务器 / 权限', value: 'server' },
            { label: '办公配件', value: 'accessory' },
          ],
        },
        validation: { required: true },
      },
      {
        id: 'ai_it_date',
        name: 'expectedDate',
        type: 'date',
        label: '期望交付日期',
        layout: { span: 12 },
        componentProps: { format: 'YYYY-MM-DD' },
        validation: { required: true },
      },
      {
        id: 'ai_it_budget',
        name: 'amount',
        type: 'money',
        label: '采购预算金额',
        layout: { span: 12 },
        componentProps: { currency: '¥', precision: 2 },
        validation: { required: true, min: 0 },
      },
      {
        id: 'ai_it_urgent',
        name: 'isUrgent',
        type: 'switch',
        label: '是否加急处理',
        layout: { span: 12 },
        componentProps: { checkedChildren: '加急', unCheckedChildren: '普通' },
        defaultValue: false,
      },
      {
        id: 'ai_it_items',
        name: 'purchaseItems',
        type: 'subform',
        label: '采购物资明细',
        layout: { span: 24 },
        componentProps: {
          addText: '添加设备项',
          maxRows: 30,
          showSummary: true,
        },
        children: [
          {
            id: 'ai_it_col_model',
            name: 'model',
            type: 'text',
            label: '型号规格',
            layout: { span: 8 },
            componentProps: { placeholder: '如：MacBook Pro 14 M4' },
            validation: { required: true },
          },
          {
            id: 'ai_it_col_qty',
            name: 'quantity',
            type: 'number',
            label: '数量',
            layout: { span: 8 },
            componentProps: { step: 1, precision: 0 },
            validation: { required: true, min: 1 },
          },
          {
            id: 'ai_it_col_amt',
            name: 'itemAmount',
            type: 'money',
            label: '预估金额',
            layout: { span: 8 },
            componentProps: { currency: '¥', precision: 2, showSummary: true },
            validation: { required: true, min: 0 },
          },
        ],
      },
      {
        id: 'ai_it_reason',
        name: 'reason',
        type: 'textarea',
        label: '申请理由',
        layout: { span: 24 },
        componentProps: {
          placeholder: '请说明业务使用场景与配置需求',
          rows: 3,
          showCount: true,
        },
        validation: { required: true },
      },
      {
        id: 'ai_it_quote',
        name: 'quoteAttachment',
        type: 'uploadFile',
        label: '报价单附件',
        layout: { span: 24 },
        componentProps: {
          accept: '.pdf,.xls,.xlsx,.png,.jpg',
          maxCount: 5,
          maxSizeMB: 20,
        },
      },
    ],
    rules: [],
  }
}

const LOCAL_BLUEPRINTS: readonly LocalBlueprint[] = [
  {
    id: 'it-purchase',
    title: 'IT 设备 / 权限申请表',
    keywords: [/IT|电脑|笔记本|服务器|显示器|权限|账号|VPN/i],
    build: createItResourceSchema,
  },
  {
    id: 'refund',
    title: '客户退款审批表',
    keywords: [/退款|退货|售后|赔付|订单/],
    build: createRefundSchema,
  },
  {
    id: 'onboarding',
    title: '员工入职 / 人事审批表',
    keywords: [/入职|转正|离职|招聘|面试|offer|员工/i],
    build: createOnboardingSchema,
  },
  {
    id: 'project',
    title: '活动 / 项目立项预算表',
    keywords: [/立项|活动|预算|营销|市场|项目|ROI/i],
    build: createProjectBudgetSchema,
  },
  {
    id: 'expense',
    title: '费用报销审批表',
    keywords: [/报销|发票|费用|差旅费|招待费|付款|借款/],
    build: () => FORM_TEMPLATE_PRESETS[0].createSchema(),
  },
  {
    id: 'leave',
    title: '请假 / 考勤申请表',
    keywords: [/请假|休假|年假|病假|调休|加班|考勤/],
    build: () => FORM_TEMPLATE_PRESETS[1].createSchema(),
  },
  {
    id: 'purchase',
    title: '采购申请表',
    keywords: [/采购|供应商|比价|物资|招采/],
    build: () => FORM_TEMPLATE_PRESETS[2].createSchema(),
  },
  {
    id: 'travel',
    title: '出差申请表',
    keywords: [/出差|差旅|行程|机票|高铁/],
    build: () => FORM_TEMPLATE_PRESETS[3].createSchema(),
  },
  {
    id: 'seal',
    title: '合同 / 用印申请表',
    keywords: [/用印|盖章|公章|合同|法务|签约/],
    build: () => FORM_TEMPLATE_PRESETS[4].createSchema(),
  },
]

interface InferredFieldHint {
  pattern: RegExp
  type: ApprovalFormFieldType
  label: string
  name: string
  span?: FormGridSpan
  preset?: 'email' | 'phone' | 'url' | 'idcard'
}

const CUSTOM_FIELD_HINTS: readonly InferredFieldHint[] = [
  {
    pattern: /紧急|加急/,
    type: 'switch',
    label: '是否紧急',
    name: 'isUrgent',
    span: 12,
  },
  {
    pattern: /邮箱|email/i,
    type: 'text',
    label: '电子邮箱',
    name: 'email',
    span: 12,
    preset: 'email',
  },
  {
    pattern: /手机|联系电话|电话/,
    type: 'text',
    label: '联系电话',
    name: 'phone',
    span: 12,
    preset: 'phone',
  },
  {
    pattern: /身份证/,
    type: 'text',
    label: '身份证号',
    name: 'idCard',
    span: 12,
    preset: 'idcard',
  },
  {
    pattern: /网址|链接|url/i,
    type: 'text',
    label: '相关链接',
    name: 'referenceUrl',
    span: 12,
    preset: 'url',
  },
  {
    pattern: /评分|满意度|打分/,
    type: 'rate',
    label: '评分',
    name: 'rating',
    span: 12,
  },
  {
    pattern: /进度|百分比|比例/,
    type: 'slider',
    label: '完成进度',
    name: 'progress',
    span: 12,
  },
  {
    pattern: /图片|照片|截图/,
    type: 'uploadImage',
    label: '图片凭证',
    name: 'imageFiles',
    span: 24,
  },
  {
    pattern: /附件|文件|方案|凭证|合同/,
    type: 'uploadFile',
    label: '相关附件',
    name: 'attachments',
    span: 24,
  },
  {
    pattern: /备注|补充说明/,
    type: 'textarea',
    label: '备注说明',
    name: 'remark',
    span: 24,
  },
]

/**
 * 解析提示词中的显式列数与布局偏好，以及补充字段和阈值联动
 */
function applyPromptCustomizations(
  schema: ApprovalFormSchema,
  prompt: string
): { schema: ApprovalFormSchema; notes: string[] } {
  const next = cloneDeep(schema)
  const notes: string[] = []

  // 1. 布局偏好
  if (/垂直布局|顶部标签|上下布局/.test(prompt)) {
    next.config.layout = 'vertical'
    notes.push('垂直标签布局')
  }
  const preferredSpan: FormGridSpan | null = /三列|3列/.test(prompt)
    ? 8
    : /两列|双列|2列/.test(prompt)
      ? 12
      : /单列|1列|整行/.test(prompt)
        ? 24
        : null

  if (preferredSpan) {
    const applySpan = (nodes: FormNodeSchema[]) => {
      for (const node of nodes) {
        const def = getWidgetDefinition(node.type)
        if (
          def.category === 'field' &&
          !['textarea', 'uploadFile', 'uploadImage', 'checkbox'].includes(
            node.type
          )
        ) {
          node.layout.span = preferredSpan
        }
        if (node.type === 'section' && node.children?.length) {
          applySpan(node.children)
        }
      }
    }
    applySpan(next.fields)
    notes.push(
      preferredSpan === 8
        ? '三列栅格'
        : preferredSpan === 12
          ? '两列栅格'
          : '单列布局'
    )
  }

  // 2. 补充提示词中显式提到但模板尚未覆盖的常用字段
  const existingLabels = new Set(
    collectAllNodes(next.fields).map((n) => n.label)
  )
  const existingTypes = new Set(collectAllNodes(next.fields).map((n) => n.type))

  for (const hint of CUSTOM_FIELD_HINTS) {
    if (!hint.pattern.test(prompt)) continue
    const alreadyExists =
      existingLabels.has(hint.label) ||
      (hint.type === 'uploadFile' && existingTypes.has('uploadFile')) ||
      (hint.type === 'uploadImage' && existingTypes.has('uploadImage')) ||
      (hint.preset &&
        collectAllNodes(next.fields).some(
          (n) => n.validation?.preset === hint.preset
        ))

    if (alreadyExists) continue

    const def = getWidgetDefinition(hint.type)
    const uniqueName = generateUniqueFieldName(next.fields, hint.name)
    next.fields.push({
      id: createFormNodeId(hint.type),
      name: uniqueName,
      type: hint.type,
      label: hint.label,
      layout: {
        span:
          preferredSpan && hint.span !== 24
            ? preferredSpan
            : (hint.span ?? def.defaultSpan),
      },
      componentProps: cloneDeep(def.defaultProps),
      validation: {
        required: false,
        ...(hint.preset ? { preset: hint.preset } : {}),
      },
      state: { disabled: false, readonly: false, hidden: false },
    })
    existingLabels.add(hint.label)
    notes.push(`自动补充「${hint.label}」`)
  }

  // 3. 解析金额/天数阈值提示并同步更新联动规则阈值
  const thresholdMatch = prompt.match(
    /(?:大于等于|>=|大于|超过|>)\s*(\d+(?:\.\d+)?)/
  )
  if (thresholdMatch && next.rules?.length) {
    const thresholdValue = thresholdMatch[1]
    const numericRule = next.rules.find((r) =>
      r.when.conditions.some((c) => ['gt', 'gte'].includes(c.operator))
    )
    if (numericRule) {
      numericRule.when.conditions = numericRule.when.conditions.map((c) =>
        ['gt', 'gte'].includes(c.operator) ? { ...c, value: thresholdValue } : c
      )
      numericRule.name = numericRule.name.replace(
        /\d+(?:\.\d+)?/,
        thresholdValue
      )
      notes.push(`联动阈值已设为 ${thresholdValue}`)
    }
  }

  return { schema: next, notes }
}

/**
 * 构建完全自定义的本地表单（当未命中任何行业模板时，按词组提取字段）
 */
function buildGenericFormFromPrompt(prompt: string): ApprovalFormSchema {
  const fields: FormNodeSchema[] = [
    {
      id: createFormNodeId('text'),
      name: 'title',
      type: 'text',
      label: '申请标题',
      layout: { span: 12 },
      componentProps: { placeholder: '请输入申请主题', allowClear: true },
      validation: { required: true },
    },
    {
      id: createFormNodeId('user'),
      name: 'applicant',
      type: 'user',
      label: '申请人',
      layout: { span: 12 },
      componentProps: { placeholder: '请选择申请人', allowClear: true },
      validation: { required: true },
    },
    {
      id: createFormNodeId('department'),
      name: 'department',
      type: 'department',
      label: '所属部门',
      layout: { span: 12 },
      componentProps: { placeholder: '请选择部门', allowClear: true },
      validation: { required: true },
    },
    {
      id: createFormNodeId('date'),
      name: 'applyDate',
      type: 'date',
      label: '申请日期',
      layout: { span: 12 },
      componentProps: { format: 'YYYY-MM-DD', placeholder: '请选择日期' },
      validation: { required: true },
    },
  ]

  if (/金额|费用|预算|价格|报价|款项/.test(prompt)) {
    fields.push({
      id: createFormNodeId('money'),
      name: 'amount',
      type: 'money',
      label: '涉及金额',
      layout: { span: 12 },
      componentProps: {
        currency: '¥',
        precision: 2,
        placeholder: '请输入金额',
      },
      validation: { required: true, min: 0 },
    })
  }
  if (/明细|清单|表格|子表|列表/.test(prompt)) {
    fields.push({
      id: createFormNodeId('subform'),
      name: 'detailItems',
      type: 'subform',
      label: '业务明细',
      layout: { span: 24 },
      componentProps: { addText: '新增一行', maxRows: 30, showSummary: true },
      children: [
        {
          id: createFormNodeId('text'),
          name: 'itemName',
          type: 'text',
          label: '项目名称',
          layout: { span: 12 },
          componentProps: { placeholder: '请输入项目名称' },
          validation: { required: true },
        },
        {
          id: createFormNodeId('money'),
          name: 'itemAmount',
          type: 'money',
          label: '金额',
          layout: { span: 12 },
          componentProps: { currency: '¥', precision: 2, showSummary: true },
          validation: { required: true, min: 0 },
        },
      ],
    })
  }

  fields.push({
    id: createFormNodeId('textarea'),
    name: 'reason',
    type: 'textarea',
    label: '申请事由',
    layout: { span: 24 },
    componentProps: {
      placeholder: '请详细描述业务诉求与审批说明',
      rows: 3,
      showCount: true,
    },
    validation: { required: true },
  })

  return {
    $schema: FORM_SCHEMA_URI,
    version: FORM_SCHEMA_VERSION,
    config: createDefaultFormConfig(),
    fields,
    rules: [],
  }
}

function generateLocally(
  prompt: string,
  fallbackNote?: string
): AiFormGenerateResult {
  const matched = LOCAL_BLUEPRINTS.map((bp, index) => ({
    bp,
    index,
    score: bp.keywords.reduce(
      (acc, regex) => acc + (regex.test(prompt) ? 1 : 0),
      0
    ),
  }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)[0]?.bp

  const baseSchema = matched
    ? matched.build()
    : buildGenericFormFromPrompt(prompt)
  const { schema: customized, notes } = applyPromptCustomizations(
    baseSchema,
    prompt
  )
  const sanitized = sanitizeGeneratedSchema(customized)
  const allNodes = collectAllNodes(sanitized.fields)
  const subformCount = allNodes.filter((n) => n.type === 'subform').length
  const ruleCount = sanitized.rules?.length ?? 0

  const title = matched ? matched.title : '智能定制审批表单'
  const highlights = [
    matched ? `匹配场景：${matched.title}` : '通用语义解析',
    `${allNodes.length} 个组件节点`,
    ...(subformCount ? [`${subformCount} 个明细子表`] : []),
    ...(ruleCount ? [`${ruleCount} 条联动规则`] : []),
    ...notes,
  ]

  return {
    id: createFormNodeId('ai_plan'),
    title,
    summary: `已依据描述生成结构化表单 Schema（共 ${allNodes.length} 个组件），可直接预览或一键应用到画布。`,
    engine: 'local',
    fallbackNote,
    highlights,
    schema: sanitized,
  }
}

/**
 * AI 生成表单 Schema 主入口：优先尝试 LLM 流式接口，不可用时自动无缝回退本地语义引擎
 */
export async function generateFormSchemaWithAi(
  options: AiFormGenerateOptions
): Promise<AiFormGenerateResult> {
  const prompt = options.prompt.trim()
  if (!prompt) {
    throw new Error('请先输入你想要生成的表单描述')
  }

  if (options.mode === 'local') {
    options.onProgress?.('正在通过本地语义引擎解析表单结构…')
    return generateLocally(prompt)
  }

  const llmConfig = resolveLlmConfig()
  options.onProgress?.(`正在请求模型 ${llmConfig.model} 生成表单 Schema…`)

  try {
    let accumulated = ''
    let chunkCount = 0
    for await (const chunk of streamChatCompletion(
      {
        model: llmConfig.model,
        stream: true,
        temperature: 0.25,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
      },
      { signal: options.signal }
    )) {
      accumulated += chunk
      chunkCount += 1
      if (chunkCount % 6 === 0) {
        options.onProgress?.(
          `正在流式接收 Schema（已接收 ${accumulated.length} 字符）…`
        )
      }
    }

    if (!accumulated.trim()) {
      throw new Error('模型返回内容为空')
    }

    const parsed = JSON.parse(extractJsonBlock(accumulated)) as {
      title?: string
      summary?: string
      schema?: unknown
      fields?: unknown
    }
    const schemaCandidate = parsed.schema ?? parsed
    const sanitized = sanitizeGeneratedSchema(schemaCandidate)
    const issues = validateFormSchema(sanitized).filter(
      (i) => i.level === 'error'
    )
    if (issues.length > 0 || sanitized.fields.length === 0) {
      throw new Error(issues[0]?.title ?? '生成的 Schema 缺少有效字段')
    }

    const allNodes = collectAllNodes(sanitized.fields)
    const ruleCount = sanitized.rules?.length ?? 0

    return {
      id: createFormNodeId('ai_llm'),
      title: parsed.title?.trim() || 'AI 生成表单',
      summary:
        parsed.summary?.trim() ||
        `已由 ${llmConfig.model} 生成 ${allNodes.length} 个组件的表单 Schema。`,
      engine: 'llm',
      highlights: [
        `模型：${llmConfig.model}`,
        `${allNodes.length} 个组件节点`,
        ...(ruleCount ? [`${ruleCount} 条联动规则`] : []),
        'Schema 校验通过',
      ],
      schema: sanitized,
    }
  } catch (error) {
    if (options.signal?.aborted) {
      throw new Error('已取消生成')
    }
    // 网关未配置或请求失败时自动降级到本地语义引擎，保证交互零阻断
    options.onProgress?.('AI 网关暂不可用，已自动切换本地智能语义引擎…')
    const reason =
      error instanceof Error ? error.message : '未连接到在线大模型网关'
    return generateLocally(
      prompt,
      `在线模型暂不可用（${reason}），已自动通过内置语义引擎生成`
    )
  }
}
