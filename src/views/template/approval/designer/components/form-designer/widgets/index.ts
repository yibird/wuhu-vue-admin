import type { Component } from 'vue'
import type { ApprovalFormFieldType } from '@/components/approval-designer'
import { alertWidget } from './alert'
import { cascaderWidget } from './cascader'
import { checkboxWidget } from './checkbox'
import { colorWidget } from './color'
import { dateWidget } from './date'
import { dateRangeWidget } from './date-range'
import { datetimeWidget } from './datetime'
import { departmentWidget } from './department'
import { dividerWidget } from './divider'
import { moneyWidget } from './money'
import { numberWidget } from './number'
import { radioWidget } from './radio'
import { rateWidget } from './rate'
import { sectionWidget } from './section'
import { selectWidget } from './select'
import { sliderWidget } from './slider'
import { createDefaultSubformColumns, subformWidget } from './subform'
import { switchWidget } from './switch'
import { textWidget } from './text'
import { textareaWidget } from './textarea'
import { timeWidget } from './time'
import type {
  FieldWidgetDefinition,
  FormWidgetModule,
  PaletteGroup,
  PaletteItem,
} from './types'
import { uploadFileWidget } from './upload-file'
import { uploadImageWidget } from './upload-image'
import { userWidget } from './user'

/**
 * 表单控件插件注册表（每个控件独立目录维护，新增控件只需新增目录并在此挂载）
 */
export const WIDGET_MODULES: Record<ApprovalFormFieldType, FormWidgetModule> = {
  text: textWidget,
  textarea: textareaWidget,
  number: numberWidget,
  money: moneyWidget,
  select: selectWidget,
  radio: radioWidget,
  checkbox: checkboxWidget,
  cascader: cascaderWidget,
  date: dateWidget,
  datetime: datetimeWidget,
  dateRange: dateRangeWidget,
  time: timeWidget,
  switch: switchWidget,
  slider: sliderWidget,
  rate: rateWidget,
  color: colorWidget,
  uploadFile: uploadFileWidget,
  uploadImage: uploadImageWidget,
  user: userWidget,
  department: departmentWidget,
  section: sectionWidget,
  subform: subformWidget,
  divider: dividerWidget,
  alert: alertWidget,
}

/**
 * 兼容旧引用的元数据注册表别名
 */
export const WIDGET_REGISTRY: Record<
  ApprovalFormFieldType,
  FieldWidgetDefinition
> = WIDGET_MODULES

/**
 * 获取独立控件插件模块（含渲染组件、属性面板、元数据与示例数据工厂）
 */
export function getWidgetModule(type: ApprovalFormFieldType): FormWidgetModule {
  return WIDGET_MODULES[type] ?? WIDGET_MODULES.text
}

/**
 * 获取控件元数据定义
 */
export function getWidgetDefinition(
  type: ApprovalFormFieldType
): FieldWidgetDefinition {
  return getWidgetModule(type)
}

/**
 * 解析字段/展示控件的动态渲染组件（供 <component :is="..." /> 使用）
 */
export function resolveWidgetRenderer(
  type: ApprovalFormFieldType
): Component | undefined {
  return getWidgetModule(type).render
}

function createPaletteItem(
  type: ApprovalFormFieldType,
  keywords: string,
  extra?: Partial<Omit<PaletteItem, 'id' | 'type' | 'keywords'>>
): PaletteItem {
  const widget = WIDGET_MODULES[type]
  return {
    id: type,
    type,
    label: widget.label,
    icon: widget.icon,
    keywords,
    ...extra,
  }
}

/**
 * 左侧组件面板分组配置（复用各控件目录导出的标题与图标，避免元数据重复维护）
 */
export const PALETTE_GROUPS: readonly PaletteGroup[] = [
  {
    key: 'input',
    label: '常用输入',
    icon: 'i-lucide:type',
    items: [
      createPaletteItem('text', 'text input 单行 文本 输入框'),
      createPaletteItem('textarea', 'textarea 多行 文本域 备注 说明'),
      createPaletteItem('number', 'number 数字 数量 天数'),
      createPaletteItem('money', 'money amount 金额 费用 预算 报价'),
    ],
  },
  {
    key: 'select',
    label: '选择控件',
    icon: 'i-lucide:list-checks',
    items: [
      createPaletteItem('select', 'select 下拉 选择框 字典'),
      createPaletteItem('radio', 'radio 单选'),
      createPaletteItem('checkbox', 'checkbox 复选 多选'),
      createPaletteItem('cascader', 'cascader 级联 地区 分类'),
      createPaletteItem('switch', 'switch 开关 是否 布尔'),
      createPaletteItem('slider', 'slider 滑块 进度 比例'),
      createPaletteItem('rate', 'rate 评分 星级 满意度'),
      createPaletteItem('color', 'color 颜色 色值'),
    ],
  },
  {
    key: 'datetime',
    label: '日期与媒体',
    icon: 'i-lucide:calendar',
    items: [
      createPaletteItem('date', 'date 日期'),
      createPaletteItem('datetime', 'datetime 日期时间 时间戳'),
      createPaletteItem('dateRange', 'daterange 日期区间 起止日期 请假 出差'),
      createPaletteItem('time', 'time 时间 小时 分钟'),
      createPaletteItem('uploadFile', 'upload file 附件 文件 合同 发票'),
      createPaletteItem('uploadImage', 'upload image 图片 截图 照片 凭证'),
    ],
  },
  {
    key: 'business',
    label: '业务与预设',
    icon: 'i-lucide:briefcase',
    items: [
      createPaletteItem('user', 'user 人员 员工 申请人 交接人'),
      createPaletteItem('department', 'department dept 部门 组织'),
      {
        id: 'preset-email',
        type: 'text',
        label: '电子邮箱',
        icon: 'i-lucide:mail',
        keywords: 'email 邮箱 邮件',
        componentProps: { placeholder: '请输入邮箱地址', allowClear: true },
        validationPreset: 'email',
      },
      {
        id: 'preset-phone',
        type: 'text',
        label: '手机号码',
        icon: 'i-lucide:smartphone',
        keywords: 'phone mobile 手机 电话 联系方式',
        componentProps: { placeholder: '请输入 11 位手机号', allowClear: true },
        validationPreset: 'phone',
      },
      {
        id: 'preset-idcard',
        type: 'text',
        label: '身份证号',
        icon: 'i-lucide:contact',
        keywords: 'idcard 身份证 证件',
        componentProps: {
          placeholder: '请输入 18 位身份证号',
          allowClear: true,
        },
        validationPreset: 'idcard',
      },
      {
        id: 'preset-url',
        type: 'text',
        label: '网页链接',
        icon: 'i-lucide:link',
        keywords: 'url link 链接 网址',
        componentProps: {
          placeholder: 'https://example.com',
          allowClear: true,
        },
        validationPreset: 'url',
      },
    ],
  },
  {
    key: 'layout',
    label: '布局与容器',
    icon: 'i-lucide:layout-grid',
    items: [
      createPaletteItem('section', 'section group card 分组 区块 容器 卡片', {
        createChildren: () => [],
      }),
      createPaletteItem(
        'subform',
        'subform table 明细 子表 列表 费用明细 采购清单',
        { createChildren: createDefaultSubformColumns }
      ),
      createPaletteItem('divider', 'divider 分割线 分隔'),
      createPaletteItem('alert', 'alert tip notice 提示 说明 公告'),
    ],
  },
]

export {
  buildCascaderTree,
  cloneComponentProps,
  createFormNodeId,
  DEFAULT_OPTIONS,
  DEMO_DEPARTMENTS,
  DEMO_USERS,
  normalizeOptions,
  toDayjsRangeValue,
  toDayjsValue,
  VALIDATION_PRESET_MAP,
  VALIDATION_PRESETS,
} from './shared'
export type { CascaderTreeNode } from './shared'
export type {
  FieldWidgetDefinition,
  FormWidgetModule,
  PaletteGroup,
  PaletteItem,
  ValidationPresetMeta,
  WidgetCapabilities,
  WidgetCategory,
  WidgetPropsPanelProps,
  WidgetRenderMode,
  WidgetRenderProps,
} from './types'
