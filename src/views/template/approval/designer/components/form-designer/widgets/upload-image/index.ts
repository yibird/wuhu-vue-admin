import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import UploadImageProps from './props.vue'
import UploadImageRender from './render.vue'

export const uploadImageWidget: FormWidgetModule = {
  type: 'uploadImage',
  label: '图片上传',
  icon: 'i-lucide:image-up',
  category: 'field',
  defaultSpan: 24,
  defaultProps: {
    accept: 'image/*',
    maxCount: 6,
    maxSizeMB: 10,
    tip: '支持 JPG、PNG、WebP 格式，最多 6 张',
  },
  capabilities: {
    upload: true,
    hasDataBinding: true,
    allowedInSubform: false,
  },
  render: markRaw(UploadImageRender),
  propsPanel: markRaw(UploadImageProps),
  createSampleValue: () => ['凭证图片_示例.png'],
}
