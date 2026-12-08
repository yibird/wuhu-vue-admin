import { markRaw } from 'vue'
import type { FormWidgetModule } from '../types'
import UploadFileProps from './props.vue'
import UploadFileRender from './render.vue'

export const uploadFileWidget: FormWidgetModule = {
  type: 'uploadFile',
  label: '附件上传',
  icon: 'i-lucide:paperclip',
  category: 'field',
  defaultSpan: 24,
  defaultProps: {
    accept: '.pdf,.doc,.docx,.xls,.xlsx,.zip',
    maxCount: 5,
    maxSizeMB: 20,
    tip: '支持 PDF、Word、Excel 等格式，单文件不超过 20MB',
  },
  capabilities: {
    upload: true,
    hasDataBinding: true,
    allowedInSubform: false,
  },
  render: markRaw(UploadFileRender),
  propsPanel: markRaw(UploadFileProps),
  createSampleValue: () => ['审批附件_示例.pdf'],
}
