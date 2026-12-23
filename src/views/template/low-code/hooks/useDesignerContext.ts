import { inject, provide } from 'vue'
import type { InjectionKey } from 'vue'
import type { DesignerApi } from './useDesigner'

const DESIGNER_KEY: InjectionKey<DesignerApi> = Symbol('low-code-designer')

export function provideDesigner(designer: DesignerApi) {
  provide(DESIGNER_KEY, designer)
}

export function useDesignerContext(): DesignerApi {
  const designer = inject(DESIGNER_KEY)
  if (!designer) {
    throw new Error('[low-code] Designer 上下文未注入')
  }
  return designer
}
