import { componentRegistry } from '../registry'
import type { AiPageKind, AiParsedField } from './types'

interface PresetFieldSpec extends AiParsedField {
  pattern: RegExp
}

interface PresetMetricSpec {
  key: string
  label: string
  value: string
  suffix?: string
  pattern: RegExp
}

export interface ParsedPromptIntent {
  kind: AiPageKind
  subject: string
  title: string
  columns: number
  hasFilters: boolean
  hasMetrics: boolean
  isLoginLike: boolean
  fields: AiParsedField[]
  metrics: AiParsedField[]
  mentionedMaterials: string[]
  warnings: string[]
}

const PRESET_FIELDS: PresetFieldSpec[] = [
  {
    key: 'username',
    label: '用户名',
    type: 'Input',
    required: true,
    pattern: /用户名|账号|账户|username/i,
  },
  {
    key: 'password',
    label: '密码',
    type: 'Input',
    required: true,
    pattern: /密码|口令|password/i,
    props: { type: 'password', placeholder: '请输入密码' },
  },
  { key: 'email', label: '邮箱', type: 'Input', pattern: /邮箱|邮件|email/i },
  {
    key: 'phone',
    label: '手机号',
    type: 'Input',
    pattern: /手机|电话|联系方式|phone/i,
  },
  {
    key: 'captcha',
    label: '验证码',
    type: 'Input',
    pattern: /验证码|captcha/i,
  },
  {
    key: 'remember',
    label: '记住登录状态',
    type: 'Checkbox',
    pattern: /记住我|记住密码|自动登录/,
    props: { label: '记住登录状态' },
  },
  {
    key: 'name',
    label: '姓名',
    type: 'Input',
    required: true,
    pattern: /姓名|名字/,
  },
  { key: 'age', label: '年龄', type: 'InputNumber', pattern: /年龄|age/i },
  {
    key: 'gender',
    label: '性别',
    type: 'RadioGroup',
    pattern: /性别|gender/i,
    props: {
      options: [
        { label: '男', value: 'male' },
        { label: '女', value: 'female' },
      ],
    },
  },
  {
    key: 'department',
    label: '部门',
    type: 'Select',
    pattern: /部门|科室|团队|department/i,
    props: {
      options: ['平台研发', '产品设计', '商业运营', '数据增长'].map(
        (label) => ({
          label,
          value: label,
        })
      ),
    },
  },
  {
    key: 'role',
    label: '角色',
    type: 'Select',
    pattern: /角色|权限|岗位|职位|role/i,
    props: {
      options: ['管理员', '编辑', '审核员', '访客'].map((label) => ({
        label,
        value: label,
      })),
    },
  },
  {
    key: 'status',
    label: '状态',
    type: 'Select',
    pattern: /状态|进度状态|status/i,
    props: {
      options: ['启用', '待审核', '已停用'].map((label) => ({
        label,
        value: label,
      })),
    },
  },
  {
    key: 'priority',
    label: '优先级',
    type: 'Select',
    pattern: /优先级|紧急程度|等级/,
    props: {
      options: ['高', '中', '低'].map((label) => ({ label, value: label })),
    },
  },
  {
    key: 'date',
    label: '日期',
    type: 'DatePicker',
    pattern: /创建日期|入职日期|签署日期|截止日期|日期|时间|date/i,
  },
  {
    key: 'amount',
    label: '金额',
    type: 'InputNumber',
    pattern: /金额|价格|预算|薪资|费用|单价|amount|price/i,
  },
  {
    key: 'rating',
    label: '评分',
    type: 'Rate',
    pattern: /评分|星级|满意度|rating/i,
  },
  {
    key: 'progress',
    label: '完成进度',
    type: 'Slider',
    pattern: /完成度|进度条|占比|比例/,
  },
  {
    key: 'enabled',
    label: '是否启用',
    type: 'Switch',
    pattern: /是否启用|开关|启用状态/,
  },
  {
    key: 'attachment',
    label: '附件',
    type: 'Upload',
    pattern: /附件|上传|图片|合同文件|材料/,
  },
  {
    key: 'remark',
    label: '备注',
    type: 'Textarea',
    pattern: /备注|说明|描述|简介|详情原因|remark/i,
  },
]

const PRESET_METRICS: PresetMetricSpec[] = [
  {
    key: 'revenue',
    label: '销售额',
    value: '1,286,400',
    suffix: '元',
    pattern: /销售|营收|收入|gmv/i,
  },
  {
    key: 'orders',
    label: '订单量',
    value: '8,642',
    suffix: '单',
    pattern: /订单/,
  },
  {
    key: 'users',
    label: '活跃用户',
    value: '42,180',
    suffix: '人',
    pattern: /用户|会员|客户/,
  },
  {
    key: 'conversion',
    label: '转化率',
    value: '32.6',
    suffix: '%',
    pattern: /转化|漏斗/,
  },
  {
    key: 'traffic',
    label: '访问量',
    value: '286,900',
    suffix: '次',
    pattern: /访问|流量|pv/i,
  },
  {
    key: 'alerts',
    label: '告警数',
    value: '12',
    suffix: '条',
    pattern: /告警|异常|故障/,
  },
  {
    key: 'latency',
    label: '平均耗时',
    value: '142',
    suffix: 'ms',
    pattern: /耗时|延迟|性能|响应/,
  },
  {
    key: 'inventory',
    label: '库存周转',
    value: '6.8',
    suffix: '次',
    pattern: /库存|周转|仓储/,
  },
  {
    key: 'tickets',
    label: '待办工单',
    value: '34',
    suffix: '件',
    pattern: /工单|审批|任务/,
  },
]

const SUBJECTS = [
  '销售',
  '经营',
  '运营',
  '用户',
  '成员',
  '订单',
  '商品',
  '文章',
  '员工',
  '项目',
  '客户',
  '设备',
  '工单',
  '课程',
  '库存',
  '供应商',
  '合同',
  '财务',
  '审批',
  '报销',
  '活动',
  '产品',
]

const KIND_LABELS: Record<AiPageKind, string> = {
  dashboard: '数据看板',
  table: '管理列表',
  form: '表单页',
  detail: '详情页',
  landing: '展示页',
  section: '内容区块',
}

function inferKind(text: string): AiPageKind {
  if (/添加|追加|加一个|新增一个|插入/.test(text) && !/页面|整页/.test(text)) {
    return 'section'
  }
  if (/落地页|官网|活动页|介绍页|宣传页|产品页|landing|hero/i.test(text)) {
    return 'landing'
  }
  if (/看板|大屏|仪表盘|控制台|概览|监控|指标|dashboard|kpi/i.test(text)) {
    return 'dashboard'
  }
  if (/详情|明细页|档案|查看详情|detail/i.test(text)) {
    return 'detail'
  }
  if (/登录|注册|sign\s?in|sign\s?up|login/i.test(text)) {
    return 'form'
  }
  if (/列表|表格|台账|目录|管理页|查询页|table|list|crud/i.test(text)) {
    return 'table'
  }
  if (/表单|录入|填写|新建|编辑|申请|提交|问卷|form/i.test(text)) {
    return 'form'
  }
  return 'table'
}

function inferColumns(text: string, kind: AiPageKind): number {
  if (/四列|4列|4\s*col/i.test(text)) return 4
  if (/三列|3列|3\s*col/i.test(text)) return 3
  if (/两列|二列|双列|2列|2\s*col/i.test(text)) return 2
  if (/单列|一列|1列/i.test(text)) return 1
  if (kind === 'dashboard') return 4
  if (kind === 'landing') return 3
  return 2
}

function inferFieldTypeFromLabel(label: string): {
  type: string
  props?: Record<string, unknown>
  required?: boolean
} {
  if (/密码/.test(label)) {
    return {
      type: 'Input',
      props: { type: 'password', placeholder: `请输入${label}` },
    }
  }
  if (/日期|时间|截止|入职|签署|出生|发布/.test(label)) {
    return { type: 'DatePicker', props: { placeholder: `请选择${label}` } }
  }
  if (/金额|价格|预算|数量|年龄|费用|薪资|天数|单价|人数|总额/.test(label)) {
    return { type: 'InputNumber', props: { placeholder: `请输入${label}` } }
  }
  if (/备注|说明|描述|简介|原因|内容|意见|地址|摘要/.test(label)) {
    return {
      type: 'Textarea',
      props: { rows: 3, placeholder: `请输入${label}` },
    }
  }
  if (/是否|开关|开启|启用|记住/.test(label)) {
    return { type: 'Switch' }
  }
  if (/性别/.test(label)) {
    return {
      type: 'RadioGroup',
      props: {
        options: [
          { label: '男', value: 'male' },
          { label: '女', value: 'female' },
        ],
      },
    }
  }
  if (/评分|星级|满意度/.test(label)) {
    return { type: 'Rate' }
  }
  if (/进度|比例|占比/.test(label)) {
    return { type: 'Slider' }
  }
  if (/附件|上传|文件|图片|凭证|发票/.test(label)) {
    return { type: 'Upload' }
  }
  if (/状态|类型|分类|部门|角色|级别|等级|优先级|渠道|来源|阶段/.test(label)) {
    return {
      type: 'Select',
      props: {
        placeholder: `请选择${label}`,
        options: ['默认', '处理中', '已完成'].map((item) => ({
          label: item,
          value: item,
        })),
      },
    }
  }
  return { type: 'Input', props: { placeholder: `请输入${label}` } }
}

function toFieldKey(label: string, index: number): string {
  const matched = PRESET_FIELDS.find((spec) => spec.pattern.test(label))
  if (matched) return matched.key
  if (/^[a-zA-Z][\w-]*$/.test(label)) return label.toLowerCase()
  return `field_${index + 1}`
}

/**
 * 从自然语言枚举子句中提取用户显式提到的自定义字段名
 * 例如："包含合同编号、甲方客户、签署日期、合同金额和备注"
 */
function extractExplicitFieldLabels(text: string): string[] {
  const clauseRegex =
    /(?:包含|包括|含有|字段(?:有|为|包括)?|展示|录入|填写|需要|带|有)[:：\s]*([^。；;!\n]+)/g
  const labels: string[] = []
  let match: RegExpExecArray | null

  while ((match = clauseRegex.exec(text)) !== null) {
    const segment = match[1]
      .replace(/(?:顶部|上方|下方|底部|支持|并且|并带有|带有).*/g, '')
      .trim()
    if (!segment) continue
    const parts = segment
      .split(/[、,，/]|(?:\s*(?:以及|和|与|及)\s*)/)
      .map((item) =>
        item
          .replace(/^(?:一个|多个|支持|可|显示|展示)/, '')
          .replace(/(?:字段|输入框|按钮|筛选|搜索|指标|等|卡片)$/, '')
          .trim()
      )
      .filter((item) => item.length >= 2 && item.length <= 12)
    for (const part of parts) {
      if (!labels.includes(part)) labels.push(part)
    }
  }
  return labels
}

/**
 * 识别用户在提示词中提到的远程/已注册物料
 */
function findMentionedRemoteMaterials(text: string): string[] {
  const lower = text.toLowerCase()
  const matched: string[] = []
  for (const item of componentRegistry.list()) {
    if (!item.bundle) continue
    const title = item.definition.title.toLowerCase()
    const type = item.definition.type.toLowerCase()
    if (lower.includes(title) || lower.includes(type)) {
      matched.push(item.definition.type)
    }
  }
  return matched
}

/**
 * 解析自然语言提示词为结构化页面意图
 */
export function parsePromptIntent(prompt: string): ParsedPromptIntent {
  const text = prompt.trim()
  const kind = inferKind(text)
  const subject = SUBJECTS.find((item) => text.includes(item)) ?? '业务'
  const isLoginLike = /登录|注册|sign\s?in|sign\s?up|login/i.test(text)
  const title = /登录/.test(text)
    ? '账号登录'
    : /注册/.test(text)
      ? '账号注册'
      : `${subject}${KIND_LABELS[kind]}`

  const columns = inferColumns(text, kind)
  const hasFilters = /搜索|筛选|过滤|查询栏|条件/.test(text) || kind === 'table'
  const hasMetrics =
    /指标|统计|概览|卡片|汇总|kpi/i.test(text) || kind === 'dashboard'
  const mentionedMaterials = findMentionedRemoteMaterials(text)
  const warnings: string[] = []

  // 1. 提取显式列举的字段，再补充预设词库命中的字段
  const explicitLabels = extractExplicitFieldLabels(text)
  const fields: AiParsedField[] = []
  const usedKeys = new Set<string>()

  explicitLabels.forEach((label, idx) => {
    const preset = PRESET_FIELDS.find((item) => item.pattern.test(label))
    const inferred = preset
      ? { type: preset.type, props: preset.props, required: preset.required }
      : inferFieldTypeFromLabel(label)
    let key = toFieldKey(label, idx)
    if (usedKeys.has(key)) key = `${key}_${idx + 1}`
    usedKeys.add(key)
    fields.push({
      key,
      label,
      type: inferred.type,
      required: idx < 2 || inferred.required,
      props: inferred.props,
    })
  })

  for (const spec of PRESET_FIELDS) {
    if (spec.pattern.test(text) && !usedKeys.has(spec.key)) {
      const duplicatedLabel = fields.some((f) => f.label === spec.label)
      if (!duplicatedLabel) {
        usedKeys.add(spec.key)
        fields.push({
          key: spec.key,
          label: spec.label,
          type: spec.type,
          required: spec.required,
          props: spec.props,
        })
      }
    }
  }

  // 2. 指标识别
  const matchedMetrics = PRESET_METRICS.filter((m) => m.pattern.test(text))
  const metrics: AiParsedField[] = (
    matchedMetrics.length
      ? matchedMetrics
      : PRESET_METRICS.slice(0, Math.min(4, Math.max(3, columns)))
  ).map((m) => ({
    key: m.key,
    label: m.label,
    type: 'Statistic',
    props: { value: m.value, suffix: m.suffix },
  }))

  // 3. 兜底字段
  if (!fields.length && kind !== 'dashboard' && kind !== 'landing') {
    if (isLoginLike) {
      fields.push(
        { key: 'username', label: '用户名', type: 'Input', required: true },
        {
          key: 'password',
          label: '密码',
          type: 'Input',
          required: true,
          props: { type: 'password' },
        },
        {
          key: 'remember',
          label: '记住我',
          type: 'Checkbox',
          props: { label: '7 天内免登录' },
        }
      )
    } else {
      fields.push(
        { key: 'name', label: `${subject}名称`, type: 'Input', required: true },
        {
          key: 'status',
          label: '状态',
          type: 'Select',
          props: {
            options: ['进行中', '已完成', '已归档'].map((v) => ({
              label: v,
              value: v,
            })),
          },
        },
        { key: 'owner', label: '负责人', type: 'Input' },
        { key: 'date', label: '更新日期', type: 'DatePicker' },
        { key: 'remark', label: '备注说明', type: 'Textarea' }
      )
      warnings.push(
        `未检测到具体字段列表，已按「${subject}」通用业务字段生成，可在属性面板微调`
      )
    }
  }

  return {
    kind,
    subject,
    title,
    columns,
    hasFilters,
    hasMetrics,
    isLoginLike,
    fields,
    metrics,
    mentionedMaterials,
    warnings,
  }
}
