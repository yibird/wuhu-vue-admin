import type { Component } from 'vue'

/**
 * 表达式源码（受控 AST 沙箱内求值）
 */
export type Expression = string

/**
 * 物料分类角色
 * - `leaf`: 普通叶节点组件（如 Button / Input）
 * - `container`: 容器组件（如 Flex / Grid / Card / Form）
 * - `remote`: 远程/在线注册物料
 */
export type MaterialKind = 'leaf' | 'container' | 'remote'

/**
 * 布局模式
 */
export type LayoutMode = 'block' | 'flex' | 'grid' | 'free'

/**
 * 交叉轴对齐方式
 */
export type AlignItems = 'start' | 'center' | 'end' | 'stretch'

/**
 * 主轴对齐方式
 */
export type JustifyContent =
  | 'start'
  | 'center'
  | 'end'
  | 'between'
  | 'around'
  | 'evenly'

/**
 * 响应式断点（PC 为基础样式，tablet / mobile 在其上覆写）
 */
export type Breakpoint = 'tablet' | 'mobile'

/**
 * 节点样式描述（与渲染框架解耦）
 */
export interface StyleSchema {
  /**
   * 宽度
   */
  width?: string | number
  /**
   * 高度
   */
  height?: string | number
  /**
   * 最小宽度
   */
  minWidth?: string | number
  /**
   * 最大宽度
   */
  maxWidth?: string | number
  /**
   * 最小高度
   */
  minHeight?: string | number
  /**
   * 最大高度
   */
  maxHeight?: string | number
  /**
   * 内边距
   */
  padding?: string
  /**
   * 外边距
   */
  margin?: string
  /**
   * 子元素间距（px）
   */
  gap?: number
  /**
   * 定位方式
   */
  position?: 'static' | 'relative' | 'absolute'
  /**
   * 自由布局 X 坐标
   */
  left?: number
  /**
   * 自由布局 Y 坐标
   */
  top?: number
  /**
   * 层级
   */
  zIndex?: number
  /**
   * 容器布局模式
   */
  layout?: LayoutMode
  /**
   * Flex 主轴方向
   */
  direction?: 'row' | 'column'
  /**
   * 交叉轴对齐
   */
  align?: AlignItems
  /**
   * 主轴对齐
   */
  justify?: JustifyContent
  /**
   * Flex 是否允许换行
   */
  wrap?: boolean
  /**
   * Grid 列数
   */
  columns?: number
  /**
   * 在父级 Grid 中的跨列数
   */
  span?: number
  /**
   * 背景色或渐变
   */
  background?: string
  /**
   * 文字颜色
   */
  color?: string
  /**
   * 字号（px）
   */
  fontSize?: number
  /**
   * 字重
   */
  fontWeight?: number | 'normal' | 'bold'
  /**
   * 文本对齐
   */
  textAlign?: 'left' | 'center' | 'right'
  /**
   * 边框宽度（px）
   */
  borderWidth?: number
  /**
   * 边框样式
   */
  borderStyle?: 'solid' | 'dashed' | 'dotted'
  /**
   * 边框颜色
   */
  borderColor?: string
  /**
   * 圆角（px）
   */
  borderRadius?: number
  /**
   * 盒阴影
   */
  shadow?: string
  /**
   * 不透明度（0-1）
   */
  opacity?: number
  /**
   * 溢出处理
   */
  overflow?: 'visible' | 'hidden' | 'auto'
  /**
   * 自定义样式类名
   */
  className?: string
  /**
   * 节点自定义内联 CSS 声明（如 `backdrop-filter: blur(8px);`）
   */
  customCss?: string
  /**
   * 断点样式覆写
   */
  responsive?: Partial<Record<Breakpoint, Omit<StyleSchema, 'responsive'>>>
}

/**
 * Marsview 可视化事件流节点类型
 */
export type EventFlowNodeType =
  | 'requestApi'
  | 'setVariable'
  | 'condition'
  | 'confirm'
  | 'componentMethod'
  | 'showMessage'
  | 'showNotification'
  | 'navigate'
  | 'openUrl'
  | 'delay'
  | 'runScript'
  | 'copy'
  | 'reloadPage'

/**
 * 可视化事件流节点（支持条件、确认框、接口成功/失败等树形分支）
 */
export interface EventFlowNode {
  /**
   * 节点唯一 ID
   */
  id: string
  /**
   * 节点动作类型
   */
  type: EventFlowNodeType
  /**
   * 自定义展示标题
   */
  title?: string
  /**
   * 是否启用该节点
   *
   * @default true
   */
  enabled?: boolean
  /**
   * 节点配置参数（按类型约定结构）
   */
  config: Record<string, unknown>
  /**
   * 条件满足分支（condition）
   */
  trueBranch?: EventFlowNode[]
  /**
   * 条件不满足分支（condition）
   */
  falseBranch?: EventFlowNode[]
  /**
   * 确认弹窗点击确定分支（confirm）
   */
  okBranch?: EventFlowNode[]
  /**
   * 确认弹窗点击取消分支（confirm）
   */
  cancelBranch?: EventFlowNode[]
  /**
   * 接口请求成功分支（requestApi）
   */
  successBranch?: EventFlowNode[]
  /**
   * 接口请求失败分支（requestApi）
   */
  errorBranch?: EventFlowNode[]
}

/**
 * 组件事件绑定
 */
export interface EventSchema {
  /**
   * 事件名（如 click / change / finish）
   */
  name: string
  /**
   * 依次执行的 Action ID 列表（兼容模式）
   */
  actions: string[]
  /**
   * 可视化编排的事件流节点列表
   */
  flow?: EventFlowNode[]
  /**
   * 是否启用该事件绑定
   *
   * @default true
   */
  enabled?: boolean
}

/**
 * 节点动态条件控制
 */
export interface NodeConditionSchema {
  /**
   * 显示条件表达式
   */
  visible?: Expression
  /**
   * 禁用条件表达式
   */
  disabled?: Expression
}

/**
 * 节点设计态元信息（不影响运行时渲染语义）
 */
export interface NodeMetaSchema {
  /**
   * 设计器内是否锁定
   */
  locked?: boolean
  /**
   * 设计器内是否隐藏
   */
  hidden?: boolean
  /**
   * 物料版本标记
   */
  materialVersion?: string
}

/**
 * 树形组件节点 Schema（序列化与外部交换的唯一标准格式）
 */
export interface ComponentSchema {
  /**
   * 唯一节点 ID
   */
  id: string
  /**
   * 物料类型标识（对应 ComponentRegistry）
   */
  type: string
  /**
   * 自定义节点名称
   */
  name?: string
  /**
   * 静态属性配置
   */
  props?: Record<string, unknown>
  /**
   * 动态表达式绑定（propName -> Expression）
   */
  bindings?: Record<string, Expression>
  /**
   * 样式描述
   */
  style?: StyleSchema
  /**
   * 事件绑定列表
   */
  events?: EventSchema[]
  /**
   * 条件渲染与禁用表达式
   */
  condition?: NodeConditionSchema
  /**
   * 设计态元信息
   */
  meta?: NodeMetaSchema
  /**
   * 子节点列表
   */
  children?: ComponentSchema[]
}

/**
 * 内存归一化节点记录（不含 children 数组，父子关系由 DocumentStore 维护）
 */
export type FlatNodeRecord = Omit<ComponentSchema, 'children'>

/**
 * 静态值或表达式值包装
 */
export type ValueSchema =
  | {
      type: 'value'
      value: unknown
    }
  | {
      type: 'expression'
      value: Expression
    }

/**
 * 数据源配置
 */
export interface DataSourceSchema {
  /**
   * 唯一标识
   */
  id: string
  /**
   * 数据源名称
   */
  name: string
  /**
   * 数据源类型
   */
  type: 'static' | 'rest'
  /**
   * 连接或静态数据配置
   */
  config: {
    url?: string
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
    headers?: Record<string, string>
    value?: ValueSchema
    timeout?: number
    /**
     * 结果字段提取路径（如 `data.list`）
     */
    dataPath?: string
    /**
     * 是否开启 Mock 数据返回
     */
    useMock?: boolean
    /**
     * Mock 静态数据
     */
    mockData?: unknown
    /**
     * 响应结果字段映射（兼容 Marsview 接口规范）
     */
    resultMap?: {
      codeField?: string
      dataField?: string
      msgField?: string
      successCode?: string | number
    }
  }
}

/**
 * 查询配置
 */
export interface QuerySchema {
  /**
   * 查询 ID（表达式中通过 queries.<id> 访问）
   */
  id: string
  /**
   * 查询名称
   */
  name: string
  /**
   * 关联的数据源 ID
   */
  dataSourceId: string
  /**
   * 查询参数
   */
  params?: Record<string, ValueSchema>
  /**
   * 结果转换表达式（可用 `_` 引用原始结果）
   */
  transform?: Expression
  /**
   * 触发方式
   *
   * @default 'manual'
   */
  trigger?: 'manual' | 'pageLoad'
  /**
   * 轮询间隔（ms）
   */
  interval?: number
  /**
   * 失败时是否中断抛出
   *
   * @default false
   */
  strict?: boolean
}

/**
 * 动作实例
 */
export interface ActionSchema {
  /**
   * 动作 ID
   */
  id: string
  /**
   * 动作名称
   */
  name?: string
  /**
   * 动作类型（对应 ActionRegistry）
   */
  type: string
  /**
   * 动作参数
   */
  params?: Record<string, ValueSchema>
}

/**
 * 工作流：执行动作步骤
 */
export interface ActionStepSchema {
  id: string
  type: 'action'
  action: string
}

/**
 * 工作流：条件分支步骤
 */
export interface ConditionStepSchema {
  id: string
  type: 'condition'
  condition: Expression
  then: WorkflowStepSchema[]
  else?: WorkflowStepSchema[]
}

/**
 * 工作流：并行执行步骤
 */
export interface ParallelStepSchema {
  id: string
  type: 'parallel'
  steps: WorkflowStepSchema[]
}

/**
 * 工作流：循环执行步骤
 */
export interface LoopStepSchema {
  id: string
  type: 'loop'
  items: Expression
  item?: string
  steps: WorkflowStepSchema[]
}

export type WorkflowStepSchema =
  | ActionStepSchema
  | ConditionStepSchema
  | ParallelStepSchema
  | LoopStepSchema

export type WorkflowStep = WorkflowStepSchema & {
  onError?: WorkflowStepSchema[]
}

/**
 * 工作流触发器
 */
export interface TriggerSchema {
  type: 'manual' | 'pageLoad' | 'componentEvent' | 'schedule' | 'webhook'
  config?: Record<string, unknown>
}

/**
 * 工作流配置
 */
export interface WorkflowSchema {
  id: string
  name: string
  description?: string
  trigger?: TriggerSchema
  steps: WorkflowStep[]
}

/**
 * 应用或页面级变量
 */
export interface VariableSchema {
  id: string
  name: string
  type: 'string' | 'number' | 'boolean' | 'json'
  initial?: ValueSchema
  scope: 'app' | 'page'
  description?: string
}

/**
 * 应用主题配置
 */
export interface ThemeSchema {
  primaryColor?: string
  borderRadius?: number
  fontSize?: number
  background?: string
  mode?: 'light' | 'dark'
}

/**
 * 权限资源操作项
 */
export interface PermissionResourceSchema {
  resource: string
  actions: string[]
}

/**
 * 权限角色定义
 */
export interface PermissionRoleSchema {
  id: string
  name: string
  permissions: PermissionResourceSchema[]
}

/**
 * 权限配置
 */
export interface PermissionSchema {
  roles: PermissionRoleSchema[]
  /**
   * 页面权限：pageId -> 允许的角色 ID 列表
   */
  pages?: Record<string, string[]>
}

/**
 * 发布环境标识（测试 / 预发布 / 生产）
 */
export type PublishEnv = 'stg' | 'pre' | 'prd'

/**
 * 页面协作成员角色
 */
export type MemberRole = 'owner' | 'developer' | 'viewer'

/**
 * 页面/应用协作成员
 */
export interface MemberSchema {
  /**
   * 成员唯一 ID
   */
  id: string
  /**
   * 成员姓名
   */
  name: string
  /**
   * 成员邮箱或账号
   */
  email: string
  /**
   * 成员角色
   */
  role: MemberRole
  /**
   * 加入时间戳
   */
  joinedAt: number
}

/**
 * 页面 Schema
 */
export interface PageSchema {
  id: string
  name: string
  path: string
  description?: string
  /**
   * 页面初始化生命周期事件流
   */
  onLoad?: EventFlowNode[]
  /**
   * 页面级自定义 CSS
   */
  customCss?: string
  components: ComponentSchema[]
}

/**
 * 应用基础信息
 */
export interface AppSchema {
  id: string
  name: string
  description?: string
  version: string
}

/**
 * 远程物料依赖声明（随应用 Schema 持久化，确保运行时可自动恢复远程物料）
 */
export interface MaterialRefSchema {
  type: string
  name: string
  version: string
  bundle: BundleSchema
}

/**
 * 应用完整 Schema（v3.0.0）
 */
export interface ApplicationSchema {
  /**
   * Schema 协议版本号
   */
  version: string
  app: AppSchema
  pages: PageSchema[]
  dataSources: DataSourceSchema[]
  queries: QuerySchema[]
  actions: ActionSchema[]
  workflows: WorkflowSchema[]
  variables: VariableSchema[]
  theme?: ThemeSchema
  permissions?: PermissionSchema
  /**
   * 应用协作成员列表
   */
  members?: MemberSchema[]
  /**
   * 应用引用到的远程物料清单
   */
  materials?: MaterialSchema[]
}

/**
 * 远程物料加载格式
 * - `esm`: 标准 ES Module URL（支持 default 或命名导出）
 * - `global`: 全局脚本（通过 window.__WUHU_LOW_CODE__.register 或 window[globalName] 注册）
 * - `inline`: 在线代码物料（源码直接编译为 Blob ESM 模块，离线可用）
 */
export type BundleFormat = 'esm' | 'global' | 'inline'

/**
 * 物料 Bundle 描述
 */
export interface BundleSchema {
  /**
   * 远程脚本地址（inline 格式下可为空或标识名）
   */
  url: string
  /**
   * 加载格式
   */
  format: BundleFormat
  /**
   * 物料版本
   */
  version: string
  /**
   * Global/UMD 模式下挂载在 window 上的变量名（可选）
   */
  globalName?: string
  /**
   * 在线代码物料的 JS/ESM 源码（仅 inline 格式使用）
   */
  code?: string
  /**
   * 子资源完整性校验（标准 SRI Base64，如 sha384-...）
   */
  integrity?: string
  /**
   * 伴随加载的外部样式 URL 列表
   */
  styles?: string[]
  /**
   * 加载超时时间（ms）
   *
   * @default 15000
   */
  timeout?: number
}

/**
 * 物料注册信息（可序列化持久化）
 */
export interface MaterialSchema {
  id: string
  type: string
  name: string
  version: string
  description?: string
  icon?: string
  category?: string
  definition: ComponentDefinition
  bundle: BundleSchema
}

/**
 * 属性面板字段编辑器类型
 */
export type PropFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'switch'
  | 'select'
  | 'radio'
  | 'slider'
  | 'color'
  | 'icon'
  | 'options'
  | 'columns'
  | 'rules'
  | 'json'

export interface PropFieldOption {
  label: string
  value: string | number | boolean
}

/**
 * 属性字段定义
 */
export interface PropField {
  key: string
  label: string
  type: PropFieldType
  description?: string
  placeholder?: string
  options?: PropFieldOption[]
  min?: number
  max?: number
  step?: number
  defaultValue?: unknown
  group?: string
  suffix?: string
  /**
   * 是否允许绑定表达式
   *
   * @default true
   */
  bindable?: boolean
}

/**
 * 事件定义
 */
export interface EventField {
  name: string
  label: string
  description?: string
}

/**
 * 组件可被事件流调用的实例方法定义
 */
export interface ComponentMethodField {
  /**
   * 方法标识（如 open / close / validate / reload）
   */
  name: string
  /**
   * 方法中文名称
   */
  label: string
  /**
   * 方法用途说明
   */
  description?: string
  /**
   * 是否接受参数
   */
  hasArg?: boolean
  /**
   * 参数占位提示
   */
  argPlaceholder?: string
}

/**
 * 组件物料定义（能力元数据与组件实现）
 */
export interface ComponentDefinition {
  type: string
  title: string
  description?: string
  category: string
  icon?: string
  kind: MaterialKind
  version?: string
  /**
   * 是否允许拖入子节点
   */
  acceptsChildren?: boolean
  /**
   * 允许的子组件类型白名单（为空表示不限制）
   */
  allowedChildren?: string[]
  /**
   * 是否允许在画布上拖拽调整尺寸
   */
  resizable?: boolean
  props: PropField[]
  events: EventField[]
  /**
   * 组件可暴露给事件流调用的方法列表
   */
  methods?: ComponentMethodField[]
  defaultProps: Record<string, unknown>
  defaultStyle?: StyleSchema
  defaultChildren?: ComponentSchema[] | (() => ComponentSchema[])
  slot?: string
  /**
   * 表单模型双向绑定协议
   */
  model?: { prop: string; event: string }
  tips?: string[]
  /**
   * 内置组件实现（序列化时剥离）
   */
  renderer?: Component
}

export const SCHEMA_VERSION = '3.0.0'
