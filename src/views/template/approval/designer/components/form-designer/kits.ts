import type {
  ApprovalFormSchema,
  FormLinkageRule,
  FormNodeSchema,
} from '@/components/approval-designer'
import {
  FORM_SCHEMA_URI,
  FORM_SCHEMA_VERSION,
} from '@/components/approval-designer'
import { createDefaultFormConfig } from './schema'

/**
 * 可追加的业务字段组合套件
 */
export interface FormBusinessKit {
  /**
   * @desc 套件唯一标识
   */
  id: string
  /**
   * @desc 套件标题
   */
  title: string
  /**
   * @desc 套件功能简述
   */
  description: string
  /**
   * @desc 套件图标
   */
  icon: string
  /**
   * @desc 业务分类标签
   */
  category: string
  /**
   * @desc 搜索关键词（中英文）
   */
  keywords: string
  /**
   * @desc 套件包含的核心字段摘要标签
   */
  fieldSummary: readonly string[]
  /**
   * @desc 构造可追加的局部表单 Schema 片段
   */
  createFragment: () => {
    fields: FormNodeSchema[]
    rules?: FormLinkageRule[]
  }
}

/**
 * 将套件片段包装为标准 ApprovalFormSchema，供 appendFormSchema 复用
 */
export function buildKitAppendSchema(kit: FormBusinessKit): ApprovalFormSchema {
  const fragment = kit.createFragment()
  return {
    $schema: FORM_SCHEMA_URI,
    version: FORM_SCHEMA_VERSION,
    config: createDefaultFormConfig(),
    fields: fragment.fields,
    rules: fragment.rules ?? [],
  }
}

export const FORM_BUSINESS_KITS: readonly FormBusinessKit[] = [
  {
    id: 'kit-applicant-info',
    title: '申请人信息组',
    description: '标准审批抬头分组，快速补充申请人、部门、日期与联系方式',
    icon: 'i-lucide:user-round',
    category: '通用',
    keywords: '申请人 部门 日期 电话 抬头 基本信息 applicant user department',
    fieldSummary: ['申请人', '所属部门', '申请日期', '联系电话'],
    createFragment: () => ({
      fields: [
        {
          id: 'kit_applicant_sec',
          type: 'section',
          label: '申请人信息',
          layout: { span: 24 },
          componentProps: { bordered: true, collapsible: false },
          children: [
            {
              id: 'kit_applicant_user',
              name: 'applicant',
              type: 'user',
              label: '申请人',
              layout: { span: 12 },
              componentProps: { placeholder: '请选择申请人', allowClear: true },
              validation: { required: true },
            },
            {
              id: 'kit_applicant_dept',
              name: 'department',
              type: 'department',
              label: '所属部门',
              layout: { span: 12 },
              componentProps: { placeholder: '请选择部门', allowClear: true },
              validation: { required: true },
            },
            {
              id: 'kit_applicant_date',
              name: 'applyDate',
              type: 'date',
              label: '申请日期',
              layout: { span: 12 },
              componentProps: {
                placeholder: '选择申请日期',
                format: 'YYYY-MM-DD',
              },
              validation: { required: true },
            },
            {
              id: 'kit_applicant_phone',
              name: 'contactPhone',
              type: 'text',
              label: '联系电话',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请输入 11 位手机号',
                allowClear: true,
              },
              validation: { required: false, preset: 'phone' },
            },
          ],
        },
      ],
    }),
  },
  {
    id: 'kit-expense-summary',
    title: '费用明细汇总',
    description: '明细子表 + 自动求和总金额公式 + 发票附件上传，适配报销与付款',
    icon: 'i-lucide:receipt-text',
    category: '财务',
    keywords:
      '费用 报销 明细 子表 汇总 金额 发票 expense money subform formula',
    fieldSummary: ['费用明细表', '费用合计（公式）', '发票凭证'],
    createFragment: () => ({
      fields: [
        {
          id: 'kit_exp_items',
          name: 'expenseItems',
          type: 'subform',
          label: '费用明细',
          layout: { span: 24 },
          componentProps: {
            addText: '添加费用项',
            maxRows: 30,
            showSummary: true,
          },
          children: [
            {
              id: 'kit_exp_date',
              name: 'occurDate',
              type: 'date',
              label: '发生日期',
              layout: { span: 8 },
              componentProps: { placeholder: '选择日期', format: 'YYYY-MM-DD' },
              validation: { required: true },
            },
            {
              id: 'kit_exp_desc',
              name: 'expenseReason',
              type: 'text',
              label: '费用说明',
              layout: { span: 8 },
              componentProps: { placeholder: '如：差旅机票 / 住宿费' },
              validation: { required: true },
            },
            {
              id: 'kit_exp_amount',
              name: 'itemAmount',
              type: 'money',
              label: '明细金额',
              layout: { span: 8 },
              componentProps: {
                placeholder: '0.00',
                currency: '¥',
                precision: 2,
                showChineseAmount: false,
              },
              validation: { required: true, min: 0.01 },
            },
          ],
        },
        {
          id: 'kit_exp_total',
          name: 'totalAmount',
          type: 'money',
          label: '费用合计',
          tooltip: '自动汇总上方费用明细金额',
          formula: 'SUM(expenseItems.itemAmount)',
          layout: { span: 12 },
          componentProps: {
            placeholder: '自动汇总',
            currency: '¥',
            precision: 2,
            showChineseAmount: true,
          },
          validation: { required: true, min: 0.01 },
        },
        {
          id: 'kit_exp_invoice',
          name: 'invoiceFiles',
          type: 'uploadFile',
          label: '发票与凭证',
          layout: { span: 12 },
          componentProps: {
            maxCount: 10,
            accept: '.pdf,.jpg,.jpeg,.png',
            hint: '支持 PDF 或图片发票，最多 10 份',
          },
        },
      ],
    }),
  },
  {
    id: 'kit-leave-duration',
    title: '请假时长套件',
    description:
      '假期类型、起止日期、请假天数，并自带长假（≥3天）工作交接人联动',
    icon: 'i-lucide:calendar-clock',
    category: '人事',
    keywords: '请假 假期 天数 交接 人事 联动 leave duration handover hr',
    fieldSummary: ['请假类型', '起止时间', '请假天数', '工作交接人（联动）'],
    createFragment: () => ({
      fields: [
        {
          id: 'kit_leave_sec',
          type: 'section',
          label: '请假信息',
          layout: { span: 24 },
          componentProps: { bordered: true, collapsible: false },
          children: [
            {
              id: 'kit_leave_type',
              name: 'leaveType',
              type: 'select',
              label: '请假类型',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请选择请假类型',
                allowClear: true,
                options: [
                  { label: '年假', value: 'annual' },
                  { label: '事假', value: 'personal' },
                  { label: '病假', value: 'sick' },
                  { label: '调休', value: 'comp' },
                  { label: '婚假', value: 'marriage' },
                ],
              },
              validation: { required: true },
            },
            {
              id: 'kit_leave_days',
              name: 'leaveDays',
              type: 'number',
              label: '请假天数',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请输入请假天数',
                min: 0.5,
                max: 60,
                step: 0.5,
                unit: '天',
              },
              validation: { required: true, min: 0.5 },
            },
            {
              id: 'kit_leave_range',
              name: 'leaveRange',
              type: 'dateRange',
              label: '请假时间',
              layout: { span: 12 },
              componentProps: {
                format: 'YYYY-MM-DD',
                startPlaceholder: '开始日期',
                endPlaceholder: '结束日期',
              },
              validation: { required: true },
            },
            {
              id: 'kit_leave_handover',
              name: 'handoverUser',
              type: 'user',
              label: '工作交接人',
              tooltip: '请假满 3 天时需指定工作交接人',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请选择工作交接人',
                allowClear: true,
              },
              state: { hidden: true, disabled: false, readonly: false },
            },
          ],
        },
      ],
      rules: [
        {
          id: 'kit_rule_leave_handover',
          name: '请假天数 ≥ 3 天时显示并必填工作交接人',
          enabled: true,
          when: {
            logic: 'and',
            conditions: [{ field: 'leaveDays', operator: 'gte', value: '3' }],
          },
          actions: [
            { targetId: 'kit_leave_handover', effect: 'show' },
            { targetId: 'kit_leave_handover', effect: 'require' },
          ],
        },
      ],
    }),
  },
  {
    id: 'kit-travel-itinerary',
    title: '出差行程套件',
    description: '涵盖出发地、目的地、行程日期、交通工具与差旅预估费用',
    icon: 'i-lucide:plane',
    category: '行政',
    keywords: '出差 差旅 行程 城市 交通 travel trip itinerary',
    fieldSummary: ['出发/目的城市', '出差日期', '交通工具', '预估费用'],
    createFragment: () => ({
      fields: [
        {
          id: 'kit_travel_sec',
          type: 'section',
          label: '出差行程',
          layout: { span: 24 },
          componentProps: { bordered: true, collapsible: false },
          children: [
            {
              id: 'kit_travel_from',
              name: 'departureCity',
              type: 'text',
              label: '出发城市',
              layout: { span: 12 },
              componentProps: { placeholder: '如：上海', allowClear: true },
              validation: { required: true },
            },
            {
              id: 'kit_travel_to',
              name: 'destinationCity',
              type: 'text',
              label: '目的城市',
              layout: { span: 12 },
              componentProps: { placeholder: '如：北京', allowClear: true },
              validation: { required: true },
            },
            {
              id: 'kit_travel_range',
              name: 'travelRange',
              type: 'dateRange',
              label: '出差日期',
              layout: { span: 12 },
              componentProps: {
                format: 'YYYY-MM-DD',
                startPlaceholder: '出发日期',
                endPlaceholder: '返程日期',
              },
              validation: { required: true },
            },
            {
              id: 'kit_travel_transport',
              name: 'transportMode',
              type: 'select',
              label: '交通工具',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请选择交通工具',
                options: [
                  { label: '高铁 / 动车', value: 'train' },
                  { label: '飞机', value: 'flight' },
                  { label: '自驾 / 派车', value: 'car' },
                  { label: '其他', value: 'other' },
                ],
              },
              validation: { required: true },
            },
            {
              id: 'kit_travel_budget',
              name: 'estimatedCost',
              type: 'money',
              label: '预估费用',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请输入预估差旅费',
                currency: '¥',
                precision: 2,
                showChineseAmount: true,
              },
            },
          ],
        },
      ],
    }),
  },
  {
    id: 'kit-bank-account',
    title: '收款账户套件',
    description: '适用于付款、采购结算与对公报销，规范收集收款方银行账户信息',
    icon: 'i-lucide:landmark',
    category: '财务',
    keywords: '收款 银行 账户 打款 付款 对公 bank account payment',
    fieldSummary: ['收款户名', '开户银行', '银行账号', '付款方式'],
    createFragment: () => ({
      fields: [
        {
          id: 'kit_bank_sec',
          type: 'section',
          label: '收款账户信息',
          layout: { span: 24 },
          componentProps: { bordered: true, collapsible: false },
          children: [
            {
              id: 'kit_bank_payee',
              name: 'payeeName',
              type: 'text',
              label: '收款户名',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请输入收款人或公司全称',
                allowClear: true,
              },
              validation: { required: true },
            },
            {
              id: 'kit_bank_name',
              name: 'bankName',
              type: 'text',
              label: '开户银行',
              layout: { span: 12 },
              componentProps: {
                placeholder: '如：招商银行上海陆家嘴支行',
                allowClear: true,
              },
              validation: { required: true },
            },
            {
              id: 'kit_bank_account',
              name: 'bankAccount',
              type: 'text',
              label: '银行账号',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请输入银行卡或对公账号',
                allowClear: true,
              },
              validation: { required: true },
            },
            {
              id: 'kit_bank_method',
              name: 'paymentMethod',
              type: 'radio',
              label: '付款方式',
              defaultValue: 'corporate',
              layout: { span: 12 },
              componentProps: {
                direction: 'horizontal',
                options: [
                  { label: '对公转账', value: 'corporate' },
                  { label: '对私转账', value: 'personal' },
                  { label: '支票', value: 'check' },
                ],
              },
              validation: { required: true },
            },
          ],
        },
      ],
    }),
  },
  {
    id: 'kit-contract-seal',
    title: '合同用印套件',
    description:
      '收集相对方、合同金额、印章类型与合同正文附件，适用于法务合规审批',
    icon: 'i-lucide:stamp',
    category: '法务',
    keywords: '合同 用印 盖章 印章 法务 相对方 contract seal legal',
    fieldSummary: ['合同名称', '相对方', '合同金额', '印章类型', '合同附件'],
    createFragment: () => ({
      fields: [
        {
          id: 'kit_contract_sec',
          type: 'section',
          label: '合同与用印信息',
          layout: { span: 24 },
          componentProps: { bordered: true, collapsible: false },
          children: [
            {
              id: 'kit_contract_title',
              name: 'contractTitle',
              type: 'text',
              label: '合同名称',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请输入合同完整标题',
                allowClear: true,
              },
              validation: { required: true },
            },
            {
              id: 'kit_contract_party',
              name: 'counterparty',
              type: 'text',
              label: '相对方名称',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请输入签约对方公司名称',
                allowClear: true,
              },
              validation: { required: true },
            },
            {
              id: 'kit_contract_amount',
              name: 'contractAmount',
              type: 'money',
              label: '合同金额',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请输入合同总金额',
                currency: '¥',
                precision: 2,
                showChineseAmount: true,
              },
              validation: { required: true, min: 0 },
            },
            {
              id: 'kit_contract_seals',
              name: 'sealTypes',
              type: 'checkbox',
              label: '印章类型',
              layout: { span: 12 },
              componentProps: {
                direction: 'horizontal',
                options: [
                  { label: '公章', value: 'official' },
                  { label: '合同专用章', value: 'contract' },
                  { label: '法人章', value: 'legal' },
                  { label: '财务章', value: 'finance' },
                ],
              },
              validation: { required: true },
            },
            {
              id: 'kit_contract_file',
              name: 'contractAttachment',
              type: 'uploadFile',
              label: '合同正文附件',
              layout: { span: 24 },
              componentProps: {
                maxCount: 5,
                accept: '.pdf,.doc,.docx',
                hint: '请上传定稿合同（PDF / Word），最多 5 份',
              },
              validation: { required: true },
            },
          ],
        },
      ],
    }),
  },
]
