import { inject } from 'vue'
import type { InjectionKey, ShallowRef } from 'vue'
import type {
  ApprovalFormFieldType,
  FormGridSpan,
  FormNodeSchema,
} from '@/components/approval-designer'
import type { FormDragSource, FormDropTarget } from './useFormDesigner'

/**
 * 表单设计器画布共享的高频交互状态与操作契约
 *
 * 通过 provide/inject 向递归 CanvasNode 下发，避免 selectedId / dropTarget 变化引发整树 props 重渲染与多层事件透传。
 */
export interface FormDesignerCanvasContext {
  /**
   * @desc 当前选中节点 ID
   */
  selectedId: Readonly<ShallowRef<string | null>>
  /**
   * @desc 当前拖拽源
   */
  dragSource: Readonly<ShallowRef<FormDragSource | null>>
  /**
   * @desc 当前命中的有效投放目标
   */
  dropTarget: Readonly<ShallowRef<FormDropTarget | null>>
  /**
   * @desc 当前拖拽悬停但不允许放入的容器 ID（用于红色禁用态反馈）
   */
  invalidDropContainerId: Readonly<ShallowRef<string | null>>
  /**
   * @desc 存在校验错误的节点 ID 集合
   */
  errorNodeIds: Readonly<ShallowRef<ReadonlySet<string>>>
  /**
   * @desc 当前正在画布上拖拽调宽的节点 ID
   */
  resizingNodeId: Readonly<ShallowRef<string | null>>
  /**
   * @desc 当前处于画布行内标题编辑态的节点 ID
   */
  editingNodeId: Readonly<ShallowRef<string | null>>
  /**
   * @desc 选中节点
   */
  selectNode: (id: string) => void
  /**
   * @desc 上移或下移节点
   */
  moveNode: (id: string, offset: -1 | 1) => void
  /**
   * @desc 复制副本
   */
  duplicateNode: (id: string) => void
  /**
   * @desc 删除节点
   */
  removeNode: (id: string) => void
  /**
   * @desc 行内重命名节点标题
   */
  renameNode: (id: string, label: string) => void
  /**
   * @desc 实时调整节点 24 栅格宽度
   */
  setNodeSpan: (id: string, span: FormGridSpan) => void
  /**
   * @desc 标记当前正在拖拽调宽的节点
   */
  setResizingNodeId: (id: string | null) => void
  /**
   * @desc 切换当前行内标题编辑的节点
   */
  setEditingNodeId: (id: string | null) => void
  /**
   * @desc 在空明细子表中一键添加常用列
   */
  quickAddColumn: (
    containerId: string,
    type: ApprovalFormFieldType,
    label?: string
  ) => void
  /**
   * @desc 在鼠标位置打开节点右键上下文菜单
   */
  openContextMenu: (event: MouseEvent, node: FormNodeSchema) => void
}

export const FORM_DESIGNER_CANVAS_KEY: InjectionKey<FormDesignerCanvasContext> =
  Symbol('form-designer-canvas')

/**
 * 读取画布共享上下文
 */
export function useFormDesignerCanvas(): FormDesignerCanvasContext {
  const ctx = inject(FORM_DESIGNER_CANVAS_KEY)
  if (!ctx) {
    throw new Error(
      'useFormDesignerCanvas must be used inside FormDesignStep provider'
    )
  }
  return ctx
}
