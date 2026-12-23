export type { CropperPickerEmits, CropperPickerProps } from './src/types'

export const CropperPicker = defineAsyncComponent(
  () => import('./src/cropper-picker.vue')
)
