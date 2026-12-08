import type { ApprovalFormSchema } from '@/components/approval-designer'
import {
  FORM_SCHEMA_URI,
  FORM_SCHEMA_VERSION,
} from '@/components/approval-designer'
import { createDefaultFormConfig } from './schema'

/**
 * 表单快捷场景模板
 */
export interface FormTemplatePreset {
  /**
   * @desc 模板唯一标识
   */
  id: string
  /**
   * @desc 模板标题
   */
  title: string
  /**
   * @desc 模板简述
   */
  description: string
  /**
   * @desc 图标名
   */
  icon: string
  /**
   * @desc 场景分类标签
   */
  category: string
  /**
   * @desc 构造完整 v2 表单 Schema
   */
  createSchema: () => ApprovalFormSchema
}

export const FORM_TEMPLATE_PRESETS: readonly FormTemplatePreset[] = [
  {
    id: 'expense',
    title: '费用报销单',
    description: '含费用明细子表、自动汇总金额与大额超标说明联动',
    icon: 'i-lucide:receipt-text',
    category: '财务',
    createSchema: () => ({
      $schema: FORM_SCHEMA_URI,
      version: FORM_SCHEMA_VERSION,
      config: { ...createDefaultFormConfig(), submitText: '提交报销' },
      fields: [
        {
          id: 'tpl_exp_alert',
          type: 'alert',
          label: '报销须知',
          layout: { span: 24 },
          componentProps: {
            alertType: 'info',
            content:
              '单笔报销超过 5,000 元需补充预算说明并附完整电子发票，财务将在 3 个工作日内复核打款。',
            showIcon: true,
          },
        },
        {
          id: 'tpl_exp_base',
          type: 'section',
          label: '基本信息',
          layout: { span: 24 },
          componentProps: { bordered: true, collapsible: false },
          children: [
            {
              id: 'tpl_exp_applicant',
              name: 'applicant',
              type: 'user',
              label: '申请人',
              layout: { span: 12 },
              componentProps: { placeholder: '请选择申请人', allowClear: true },
              validation: { required: true },
            },
            {
              id: 'tpl_exp_dept',
              name: 'department',
              type: 'department',
              label: '费用归属部门',
              layout: { span: 12 },
              componentProps: { placeholder: '请选择部门', allowClear: true },
              validation: { required: true },
            },
            {
              id: 'tpl_exp_type',
              name: 'expenseType',
              type: 'select',
              label: '报销类型',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请选择报销类型',
                allowClear: true,
                options: [
                  { label: '差旅交通费', value: 'travel' },
                  { label: '业务招待费', value: 'hospitality' },
                  { label: '办公采购费', value: 'office' },
                  { label: '市场推广费', value: 'marketing' },
                ],
              },
              validation: { required: true },
            },
            {
              id: 'tpl_exp_amount',
              name: 'amount',
              type: 'money',
              label: '报销总金额',
              tooltip: '自动汇总下方费用明细，无需手动填写',
              formula: 'SUM(expenseItems.itemAmount)',
              layout: { span: 12 },
              componentProps: {
                placeholder: '自动汇总明细金额',
                currency: '¥',
                precision: 2,
                showChineseAmount: true,
              },
              validation: { required: true, min: 0.01 },
            },
          ],
        },
        {
          id: 'tpl_exp_items',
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
              id: 'tpl_exp_col_date',
              name: 'occurDate',
              type: 'date',
              label: '发生日期',
              layout: { span: 8 },
              componentProps: { placeholder: '选择日期', format: 'YYYY-MM-DD' },
              validation: { required: true },
            },
            {
              id: 'tpl_exp_col_item',
              name: 'category',
              type: 'text',
              label: '费用事由',
              layout: { span: 8 },
              componentProps: { placeholder: '如：上海差旅机票' },
              validation: { required: true },
            },
            {
              id: 'tpl_exp_col_fee',
              name: 'itemAmount',
              type: 'money',
              label: '明细金额',
              layout: { span: 8 },
              componentProps: {
                placeholder: '0.00',
                currency: '¥',
                precision: 2,
                showSummary: true,
              },
              validation: { required: true, min: 0 },
            },
          ],
        },
        {
          id: 'tpl_exp_high_note',
          name: 'budgetExplain',
          type: 'textarea',
          label: '大额预算说明',
          description: '金额达到 5,000 元时自动展示并要求填写',
          layout: { span: 24 },
          componentProps: {
            placeholder: '请说明大额支出的立项依据与预算来源',
            rows: 3,
            showCount: true,
          },
          validation: { required: false, maxLength: 300 },
          state: { hidden: true },
        },
        {
          id: 'tpl_exp_invoice',
          name: 'invoiceFiles',
          type: 'uploadFile',
          label: '电子发票 / 凭证',
          layout: { span: 24 },
          componentProps: {
            accept: '.pdf,.jpg,.jpeg,.png',
            maxCount: 10,
            maxSizeMB: 20,
            tip: '请上传清晰的 PDF 或图片发票凭证',
          },
          validation: { required: true },
        },
      ],
      rules: [
        {
          id: 'rule_exp_high',
          name: '报销金额 >= 5000 显示大额预算说明并必填',
          enabled: true,
          when: {
            logic: 'and',
            conditions: [{ field: 'amount', operator: 'gte', value: '5000' }],
          },
          actions: [
            { targetId: 'tpl_exp_high_note', effect: 'show' },
            { targetId: 'tpl_exp_high_note', effect: 'require' },
          ],
        },
      ],
    }),
  },
  {
    id: 'leave',
    title: '请假申请单',
    description: '支持假期类型、起止时间、请假天数与长假交接联动',
    icon: 'i-lucide:calendar-days',
    category: '人事',
    createSchema: () => ({
      $schema: FORM_SCHEMA_URI,
      version: FORM_SCHEMA_VERSION,
      config: { ...createDefaultFormConfig(), submitText: '提交请假申请' },
      fields: [
        {
          id: 'tpl_lv_applicant',
          name: 'applicant',
          type: 'user',
          label: '请假人',
          layout: { span: 12 },
          componentProps: { placeholder: '请选择请假人', allowClear: true },
          validation: { required: true },
        },
        {
          id: 'tpl_lv_dept',
          name: 'department',
          type: 'department',
          label: '所在部门',
          layout: { span: 12 },
          componentProps: { placeholder: '请选择部门', allowClear: true },
          validation: { required: true },
        },
        {
          id: 'tpl_lv_type',
          name: 'leaveType',
          type: 'select',
          label: '假期类型',
          layout: { span: 12 },
          componentProps: {
            placeholder: '请选择假期类型',
            allowClear: true,
            options: [
              { label: '年假', value: 'annual' },
              { label: '事假', value: 'personal' },
              { label: '病假', value: 'sick' },
              { label: '调休', value: 'comp' },
              { label: '婚假 / 产假', value: 'special' },
            ],
          },
          validation: { required: true },
        },
        {
          id: 'tpl_lv_days',
          name: 'leaveDays',
          type: 'number',
          label: '请假天数',
          layout: { span: 12 },
          componentProps: {
            placeholder: '支持 0.5 天步进',
            step: 0.5,
            precision: 1,
          },
          validation: { required: true, min: 0.5, max: 90 },
        },
        {
          id: 'tpl_lv_range',
          name: 'leavePeriod',
          type: 'dateRange',
          label: '请假起止日期',
          layout: { span: 24 },
          componentProps: {
            placeholder: '开始日期 ~ 结束日期',
            format: 'YYYY-MM-DD',
          },
          validation: { required: true },
        },
        {
          id: 'tpl_lv_handover',
          name: 'handoverUser',
          type: 'user',
          label: '工作交接人',
          description: '请假达到 3 天时自动要求指定工作交接人',
          layout: { span: 12 },
          componentProps: {
            placeholder: '请选择代理/交接同事',
            allowClear: true,
          },
          validation: { required: false },
        },
        {
          id: 'tpl_lv_phone',
          name: 'emergencyPhone',
          type: 'text',
          label: '紧急联系电话',
          layout: { span: 12 },
          componentProps: {
            placeholder: '请输入 11 位手机号',
            allowClear: true,
          },
          validation: { required: true, preset: 'phone' },
        },
        {
          id: 'tpl_lv_reason',
          name: 'reason',
          type: 'textarea',
          label: '请假事由',
          layout: { span: 24 },
          componentProps: {
            placeholder: '请简述请假原因及工作安排',
            rows: 3,
            showCount: true,
          },
          validation: { required: true, maxLength: 300 },
        },
        {
          id: 'tpl_lv_proof',
          name: 'medicalProof',
          type: 'uploadImage',
          label: '证明材料',
          description: '病假需上传医院诊断证明或病历照片',
          layout: { span: 24 },
          componentProps: { accept: 'image/*', maxCount: 4, maxSizeMB: 10 },
          state: { hidden: true },
        },
      ],
      rules: [
        {
          id: 'rule_lv_long',
          name: '请假天数 >= 3 天必填交接人',
          enabled: true,
          when: {
            logic: 'and',
            conditions: [{ field: 'leaveDays', operator: 'gte', value: '3' }],
          },
          actions: [{ targetId: 'tpl_lv_handover', effect: 'require' }],
        },
        {
          id: 'rule_lv_sick',
          name: '病假自动显示证明材料上传',
          enabled: true,
          when: {
            logic: 'and',
            conditions: [{ field: 'leaveType', operator: 'eq', value: 'sick' }],
          },
          actions: [
            { targetId: 'tpl_lv_proof', effect: 'show' },
            { targetId: 'tpl_lv_proof', effect: 'require' },
          ],
        },
      ],
    }),
  },
  {
    id: 'purchase',
    title: '采购申请单',
    description: '包含采购物品清单明细子表、预算金额与紧急程度',
    icon: 'i-lucide:shopping-cart',
    category: '采购',
    createSchema: () => ({
      $schema: FORM_SCHEMA_URI,
      version: FORM_SCHEMA_VERSION,
      config: { ...createDefaultFormConfig(), submitText: '提交采购申请' },
      fields: [
        {
          id: 'tpl_pur_title',
          name: 'purchaseTitle',
          type: 'text',
          label: '采购主题',
          layout: { span: 12 },
          componentProps: {
            placeholder: '如：研发部 Q4 服务器扩容采购',
            allowClear: true,
          },
          validation: { required: true, maxLength: 60 },
        },
        {
          id: 'tpl_pur_dept',
          name: 'department',
          type: 'department',
          label: '需求部门',
          layout: { span: 12 },
          componentProps: { placeholder: '请选择部门', allowClear: true },
          validation: { required: true },
        },
        {
          id: 'tpl_pur_urgency',
          name: 'urgency',
          type: 'radio',
          label: '紧急程度',
          layout: { span: 12 },
          componentProps: {
            options: [
              { label: '常规', value: 'normal' },
              { label: '较急', value: 'high' },
              { label: '特急', value: 'urgent' },
            ],
          },
          defaultValue: 'normal',
          validation: { required: true },
        },
        {
          id: 'tpl_pur_expect',
          name: 'expectedDate',
          type: 'date',
          label: '期望交付日期',
          layout: { span: 12 },
          componentProps: {
            placeholder: '请选择期望交付日期',
            format: 'YYYY-MM-DD',
          },
          validation: { required: true },
        },
        {
          id: 'tpl_pur_items',
          name: 'purchaseItems',
          type: 'subform',
          label: '采购物资清单',
          layout: { span: 24 },
          componentProps: {
            addText: '添加物资行',
            maxRows: 50,
            showSummary: true,
          },
          children: [
            {
              id: 'tpl_pur_col_name',
              name: 'itemName',
              type: 'text',
              label: '物资名称 / 型号',
              layout: { span: 8 },
              componentProps: { placeholder: '输入名称规格' },
              validation: { required: true },
            },
            {
              id: 'tpl_pur_col_qty',
              name: 'quantity',
              type: 'number',
              label: '数量',
              layout: { span: 8 },
              componentProps: { placeholder: '1', step: 1, precision: 0 },
              validation: { required: true, min: 1 },
            },
            {
              id: 'tpl_pur_col_price',
              name: 'subtotal',
              type: 'money',
              label: '预估小计',
              layout: { span: 8 },
              componentProps: {
                placeholder: '0.00',
                currency: '¥',
                precision: 2,
                showSummary: true,
              },
              validation: { required: true, min: 0 },
            },
          ],
        },
        {
          id: 'tpl_pur_amount',
          name: 'amount',
          type: 'money',
          label: '采购预算总额',
          layout: { span: 12 },
          componentProps: {
            placeholder: '请输入预算总额',
            currency: '¥',
            precision: 2,
          },
          validation: { required: true, min: 0 },
        },
        {
          id: 'tpl_pur_supplier',
          name: 'supplierName',
          type: 'text',
          label: '意向供应商',
          layout: { span: 12 },
          componentProps: {
            placeholder: '如有推荐供应商请填写',
            allowClear: true,
          },
        },
        {
          id: 'tpl_pur_quote',
          name: 'quoteFiles',
          type: 'uploadFile',
          label: '比价单 / 报价单',
          layout: { span: 24 },
          componentProps: {
            accept: '.pdf,.xls,.xlsx,.doc,.docx',
            maxCount: 5,
            maxSizeMB: 20,
          },
        },
      ],
      rules: [],
    }),
  },
  {
    id: 'travel',
    title: '出差申请单',
    description: '按分组组织行程与费用预估，清晰易填',
    icon: 'i-lucide:plane',
    category: '行政',
    createSchema: () => ({
      $schema: FORM_SCHEMA_URI,
      version: FORM_SCHEMA_VERSION,
      config: { ...createDefaultFormConfig(), submitText: '提交出差申请' },
      fields: [
        {
          id: 'tpl_tr_trip',
          type: 'section',
          label: '出差行程',
          layout: { span: 24 },
          componentProps: { bordered: true },
          children: [
            {
              id: 'tpl_tr_city',
              name: 'destination',
              type: 'text',
              label: '出差城市',
              layout: { span: 12 },
              componentProps: {
                placeholder: '如：深圳市南山区',
                allowClear: true,
              },
              validation: { required: true },
            },
            {
              id: 'tpl_tr_transport',
              name: 'transport',
              type: 'select',
              label: '交通工具',
              layout: { span: 12 },
              componentProps: {
                placeholder: '请选择交通工具',
                options: [
                  { label: '高铁 / 动车', value: 'train' },
                  { label: '飞机', value: 'flight' },
                  { label: '自驾 / 租车', value: 'car' },
                ],
              },
              validation: { required: true },
            },
            {
              id: 'tpl_tr_dates',
              name: 'travelRange',
              type: 'dateRange',
              label: '出差时间',
              layout: { span: 12 },
              componentProps: { format: 'YYYY-MM-DD' },
              validation: { required: true },
            },
            {
              id: 'tpl_tr_days',
              name: 'travelDays',
              type: 'number',
              label: '出差天数',
              layout: { span: 12 },
              componentProps: { step: 0.5, precision: 1 },
              validation: { required: true, min: 0.5 },
            },
          ],
        },
        {
          id: 'tpl_tr_budget',
          name: 'amount',
          type: 'money',
          label: '预估总费用',
          layout: { span: 12 },
          componentProps: {
            currency: '¥',
            precision: 2,
            placeholder: '交通+住宿+补贴',
          },
          validation: { required: true, min: 0 },
        },
        {
          id: 'tpl_tr_advance',
          name: 'needAdvance',
          type: 'switch',
          label: '是否申请备用金',
          layout: { span: 12 },
          componentProps: {
            checkedChildren: '需要',
            unCheckedChildren: '不需要',
          },
          defaultValue: false,
        },
        {
          id: 'tpl_tr_reason',
          name: 'reason',
          type: 'textarea',
          label: '出差事由与目标',
          layout: { span: 24 },
          componentProps: {
            placeholder: '请说明拜访客户或项目目标',
            rows: 3,
            showCount: true,
          },
          validation: { required: true },
        },
      ],
      rules: [],
    }),
  },
  {
    id: 'seal',
    title: '合同用印申请',
    description: '适用于合同盖章、资质用印等法务合规审批',
    icon: 'i-lucide:stamp',
    category: '法务',
    createSchema: () => ({
      $schema: FORM_SCHEMA_URI,
      version: FORM_SCHEMA_VERSION,
      config: { ...createDefaultFormConfig(), submitText: '提交用印申请' },
      fields: [
        {
          id: 'tpl_seal_contract',
          name: 'contractName',
          type: 'text',
          label: '用印文件名称',
          layout: { span: 12 },
          componentProps: {
            placeholder: '请输入完整文件或合同标题',
            allowClear: true,
          },
          validation: { required: true },
        },
        {
          id: 'tpl_seal_partner',
          name: 'counterparty',
          type: 'text',
          label: '对方单位名称',
          layout: { span: 12 },
          componentProps: {
            placeholder: '请输入签约对方企业全称',
            allowClear: true,
          },
          validation: { required: true },
        },
        {
          id: 'tpl_seal_types',
          name: 'sealTypes',
          type: 'checkbox',
          label: '申请印章类型',
          layout: { span: 24 },
          componentProps: {
            options: [
              { label: '公司公章', value: 'company' },
              { label: '合同专用章', value: 'contract' },
              { label: '财务专用章', value: 'finance' },
              { label: '法人私章', value: 'legal_person' },
            ],
          },
          defaultValue: ['contract'],
          validation: { required: true },
        },
        {
          id: 'tpl_seal_amount',
          name: 'amount',
          type: 'money',
          label: '涉及合同金额',
          layout: { span: 12 },
          componentProps: { currency: '¥', precision: 2 },
          validation: { required: false, min: 0 },
        },
        {
          id: 'tpl_seal_copies',
          name: 'copies',
          type: 'number',
          label: '用印份数',
          layout: { span: 12 },
          componentProps: { step: 1, precision: 0 },
          defaultValue: 2,
          validation: { required: true, min: 1, max: 100 },
        },
        {
          id: 'tpl_seal_file',
          name: 'contractFile',
          type: 'uploadFile',
          label: '待盖章文件终稿',
          layout: { span: 24 },
          componentProps: {
            accept: '.pdf,.doc,.docx',
            maxCount: 5,
            maxSizeMB: 30,
          },
          validation: { required: true },
        },
      ],
      rules: [],
    }),
  },
]
