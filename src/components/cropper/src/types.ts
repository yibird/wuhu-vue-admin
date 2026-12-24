export type { CropperOutputOptions } from '@wuhu-vue-ui/cropper'

export interface CropperPickerProps {
  /**
   * @desc 是否显示裁剪弹窗
   */
  open: boolean
  /**
   * @desc 弹窗标题
   * @default '裁剪图片'
   */
  title?: string
  /**
   * @desc 弹窗宽度
   * @default '600px'
   */
  width?: string | number
  /**
   * @desc 初始图片地址
   * @default ''
   */
  src?: string
  /**
   * @desc 裁剪框宽高比
   * @default 1
   */
  aspectRatio?: number
  /**
   * @desc 裁剪框初始覆盖比例（0~1）
   * @default 0.8
   */
  initialCoverage?: number
  /**
   * @desc 导出裁剪画布的尺寸选项
   * @default { width: 256, height: 256 }
   */
  canvasOptions?: {
    /**
     * 画布宽度
     */
    width?: number
    /**
     * 画布高度
     */
    height?: number
  }
  /**
   * @desc 允许选择的图片最大字节数
   * @default 10 * 1024 * 1024
   */
  maxFileSize?: number
}

export interface CropperPickerEmits {
  /**
   * @desc 弹窗开关状态变化时触发
   */
  'update:open': [value: boolean]
  /**
   * @desc 裁剪完成时触发，携带 JPEG 格式的 data URL
   */
  crop: [dataUrl: string]
}
