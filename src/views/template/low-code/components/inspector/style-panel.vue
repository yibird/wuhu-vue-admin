<template>
  <div class="grid gap-14">
    <div
      v-if="nodes.length > 1"
      class="rounded-6 bg-primary/6 px-8 py-6 text-11px text-primary"
    >
      已选中 {{ nodes.length }} 个组件，以下修改将批量生效
    </div>

    <section class="grid gap-6">
      <div class="flex-between-center">
        <span class="text-11px text-muted font-600">响应式断点</span>
        <a-segmented
          :value="scope"
          :options="scopeOptions"
          @change="scope = String($event) as StyleScope"
        />
      </div>
      <div v-if="scope !== 'base'" class="text-11px text-muted">
        当前编辑 {{ scope === 'tablet' ? '平板' : '移动端' }} 覆写样式
      </div>
    </section>

    <section class="grid gap-8 border-0 b-t-1-secondary pt-10">
      <div class="text-11px text-muted font-600">布局</div>
      <label v-if="single" class="lc-style-row">
        <span>布局模式</span>
        <a-select
          :value="baseStyle.layout as never"
          :options="layoutOptions"
          @change="setStyle({ layout: $event as never })"
        />
      </label>
      <label v-if="single && baseStyle.layout === 'flex'" class="lc-style-row">
        <span>主轴方向</span>
        <a-select
          :value="baseStyle.direction as never"
          :options="directionOptions"
          allow-clear
          @change="setStyle({ direction: ($event as never) ?? undefined })"
        />
      </label>
      <label v-if="single && baseStyle.layout === 'flex'" class="lc-style-row">
        <span>主轴对齐</span>
        <a-select
          :value="baseStyle.justify as never"
          :options="justifyOptions"
          allow-clear
          @change="setStyle({ justify: ($event as never) ?? undefined })"
        />
      </label>
      <label
        v-if="
          single && (baseStyle.layout === 'flex' || baseStyle.layout === 'grid')
        "
        class="lc-style-row"
      >
        <span>交叉轴对齐</span>
        <a-select
          :value="baseStyle.align as never"
          :options="alignOptions"
          allow-clear
          @change="setStyle({ align: ($event as never) ?? undefined })"
        />
      </label>
      <label v-if="single && baseStyle.layout === 'grid'" class="lc-style-row">
        <span>栅格列数</span>
        <a-input-number
          :value="numberOf('columns')"
          :min="1"
          :max="12"
          class="w-full"
          @change="setNumber('columns', $event)"
        />
      </label>
      <label class="lc-style-row">
        <span>子项间距</span>
        <a-input-number
          :value="numberOf('gap')"
          :min="0"
          class="w-full"
          @change="setNumber('gap', $event)"
        />
      </label>
      <label v-if="single" class="lc-style-row">
        <span>栅格跨列</span>
        <a-input-number
          :value="numberOf('span')"
          :min="1"
          :max="12"
          class="w-full"
          @change="setNumber('span', $event)"
        />
      </label>
      <label
        v-if="single && baseStyle.layout === 'flex'"
        class="lc-style-row is-switch"
      >
        <span>允许换行</span>
        <a-switch
          :checked="Boolean(baseStyle.wrap)"
          @change="setStyle({ wrap: Boolean($event) })"
        />
      </label>
    </section>

    <section class="grid gap-8 border-0 b-t-1-secondary pt-10">
      <div class="text-11px text-muted font-600">盒模型（外边距 / 内边距）</div>
      <!-- Marsview 风格可视化盒模型 -->
      <div class="lc-box-model">
        <span class="lc-box-model__tag">MARGIN</span>
        <input
          class="lc-box-input is-top"
          :value="marginSides.top"
          placeholder="0"
          title="margin-top"
          @change="setBoxSide('margin', 0, $event)"
        />
        <input
          class="lc-box-input is-right"
          :value="marginSides.right"
          placeholder="0"
          title="margin-right"
          @change="setBoxSide('margin', 1, $event)"
        />
        <input
          class="lc-box-input is-bottom"
          :value="marginSides.bottom"
          placeholder="0"
          title="margin-bottom"
          @change="setBoxSide('margin', 2, $event)"
        />
        <input
          class="lc-box-input is-left"
          :value="marginSides.left"
          placeholder="0"
          title="margin-left"
          @change="setBoxSide('margin', 3, $event)"
        />
        <div class="lc-box-model__inner">
          <span class="lc-box-model__tag">PADDING</span>
          <input
            class="lc-box-input is-top"
            :value="paddingSides.top"
            placeholder="0"
            title="padding-top"
            @change="setBoxSide('padding', 0, $event)"
          />
          <input
            class="lc-box-input is-right"
            :value="paddingSides.right"
            placeholder="0"
            title="padding-right"
            @change="setBoxSide('padding', 1, $event)"
          />
          <input
            class="lc-box-input is-bottom"
            :value="paddingSides.bottom"
            placeholder="0"
            title="padding-bottom"
            @change="setBoxSide('padding', 2, $event)"
          />
          <input
            class="lc-box-input is-left"
            :value="paddingSides.left"
            placeholder="0"
            title="padding-left"
            @change="setBoxSide('padding', 3, $event)"
          />
          <div class="lc-box-model__core">内容区</div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-6">
        <label class="lc-style-cell">
          <span>宽度</span>
          <a-input
            :value="textOf('width')"
            placeholder="auto / 100%"
            @change="setText('width', $event)"
          />
        </label>
        <label class="lc-style-cell">
          <span>高度</span>
          <a-input
            :value="textOf('height')"
            placeholder="auto / 120"
            @change="setText('height', $event)"
          />
        </label>
        <label class="lc-style-cell">
          <span>最小宽</span>
          <a-input
            :value="textOf('minWidth')"
            @change="setText('minWidth', $event)"
          />
        </label>
        <label class="lc-style-cell">
          <span>最小高</span>
          <a-input
            :value="textOf('minHeight')"
            @change="setText('minHeight', $event)"
          />
        </label>
      </div>
      <label class="lc-style-row">
        <span>内边距</span>
        <a-input
          :value="textOf('padding')"
          placeholder="12px / 8px 16px"
          @change="setText('padding', $event)"
        />
      </label>
      <label class="lc-style-row">
        <span>外边距</span>
        <a-input
          :value="textOf('margin')"
          placeholder="0px / 8px 0"
          @change="setText('margin', $event)"
        />
      </label>
    </section>

    <section class="grid gap-8 border-0 b-t-1-secondary pt-10">
      <div class="text-11px text-muted font-600">外观与排版</div>
      <div class="grid grid-cols-2 gap-6">
        <label class="lc-style-cell">
          <span>背景</span>
          <span class="flex-y-center gap-4">
            <input
              class="size-32 shrink-0 cursor-pointer rounded-6 b-1-secondary bg-transparent p-0"
              type="color"
              :value="colorOf('background')"
              @input="setColor('background', $event)"
            />
            <a-input
              :value="textOf('background')"
              @change="setText('background', $event)"
            />
          </span>
        </label>
        <label class="lc-style-cell">
          <span>文字颜色</span>
          <span class="flex-y-center gap-4">
            <input
              class="size-32 shrink-0 cursor-pointer rounded-6 b-1-secondary bg-transparent p-0"
              type="color"
              :value="colorOf('color')"
              @input="setColor('color', $event)"
            />
            <a-input
              :value="textOf('color')"
              @change="setText('color', $event)"
            />
          </span>
        </label>
        <label class="lc-style-cell">
          <span>字号</span>
          <a-input-number
            :value="numberOf('fontSize')"
            :min="10"
            :max="96"
            class="w-full"
            @change="setNumber('fontSize', $event)"
          />
        </label>
        <label class="lc-style-cell">
          <span>圆角</span>
          <a-input-number
            :value="numberOf('borderRadius')"
            :min="0"
            class="w-full"
            @change="setNumber('borderRadius', $event)"
          />
        </label>
        <label class="lc-style-cell">
          <span>边框宽度</span>
          <a-input-number
            :value="numberOf('borderWidth')"
            :min="0"
            class="w-full"
            @change="setNumber('borderWidth', $event)"
          />
        </label>
        <label class="lc-style-cell">
          <span>边框颜色</span>
          <a-input
            :value="textOf('borderColor')"
            @change="setText('borderColor', $event)"
          />
        </label>
        <label class="lc-style-cell">
          <span>不透明度</span>
          <a-input-number
            :value="numberOf('opacity')"
            :min="0"
            :max="1"
            :step="0.1"
            class="w-full"
            @change="setNumber('opacity', $event)"
          />
        </label>
        <label class="lc-style-cell">
          <span>文本对齐</span>
          <a-select
            :value="baseStyle.textAlign as never"
            :options="textAlignOptions"
            allow-clear
            @change="setStyle({ textAlign: ($event as never) ?? undefined })"
          />
        </label>
        <label class="lc-style-cell">
          <span>字重</span>
          <a-select
            :value="baseStyle.fontWeight as never"
            :options="fontWeightOptions"
            allow-clear
            @change="setStyle({ fontWeight: ($event as never) ?? undefined })"
          />
        </label>
        <label class="lc-style-cell">
          <span>溢出</span>
          <a-select
            :value="baseStyle.overflow as never"
            :options="overflowOptions"
            allow-clear
            @change="setStyle({ overflow: ($event as never) ?? undefined })"
          />
        </label>
      </div>
      <label class="lc-style-row">
        <span>盒阴影</span>
        <a-input
          :value="textOf('shadow')"
          placeholder="0 8px 24px rgb(15 23 42 / 12%)"
          @change="setText('shadow', $event)"
        />
      </label>
      <label class="lc-style-row">
        <span>自定义类</span>
        <a-input
          :value="textOf('className')"
          placeholder="UnoCSS / 自定义类名"
          @change="setText('className', $event)"
        />
      </label>
      <label class="grid gap-4">
        <span class="text-11px text-secondary"
          >自定义 CSS 声明（节点内联）</span
        >
        <a-textarea
          :value="textOf('customCss')"
          :rows="3"
          class="font-mono text-11px"
          placeholder="如：backdrop-filter: blur(8px); transition: all 0.2s;"
          @change="setText('customCss', $event)"
        />
      </label>
    </section>

    <section v-if="single" class="grid gap-8 border-0 b-t-1-secondary pt-10">
      <div class="text-11px text-muted font-600">定位（自由布局）</div>
      <label class="lc-style-row">
        <span>定位方式</span>
        <a-select
          :value="baseStyle.position as never"
          :options="positionOptions"
          allow-clear
          @change="setStyle({ position: ($event as never) ?? undefined })"
        />
      </label>
      <div class="grid grid-cols-3 gap-6">
        <label class="lc-style-cell">
          <span>X</span>
          <a-input-number
            :value="numberOf('left')"
            class="w-full"
            @change="setNumber('left', $event)"
          />
        </label>
        <label class="lc-style-cell">
          <span>Y</span>
          <a-input-number
            :value="numberOf('top')"
            class="w-full"
            @change="setNumber('top', $event)"
          />
        </label>
        <label class="lc-style-cell">
          <span>Z</span>
          <a-input-number
            :value="numberOf('zIndex')"
            class="w-full"
            @change="setNumber('zIndex', $event)"
          />
        </label>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { isNullish } from '@/utils/is'
import { useDesignerContext } from '../../hooks'

import type { FlatNodeRecord, StyleSchema } from '../../core'

type StyleScope = 'base' | 'tablet' | 'mobile'

const props = defineProps<{ nodes: FlatNodeRecord[] }>()
const designer = useDesignerContext()
const scope = shallowRef<StyleScope>('base')

const single = computed(() => props.nodes.length === 1)
const primary = computed(() => props.nodes[props.nodes.length - 1])

const baseStyle = computed<StyleSchema>(() => {
  const style = primary.value?.style ?? {}
  if (scope.value === 'base') return style
  return { ...style, ...style.responsive?.[scope.value] }
})

const scopeOptions = [
  { label: '基础', value: 'base' },
  { label: '平板', value: 'tablet' },
  { label: '移动', value: 'mobile' },
]

const layoutOptions = [
  { label: '流式 Block', value: 'block' },
  { label: '弹性 Flex', value: 'flex' },
  { label: '栅格 Grid', value: 'grid' },
  { label: '自由布局', value: 'free' },
]
const directionOptions = [
  { label: '横向', value: 'row' },
  { label: '纵向', value: 'column' },
]
const justifyOptions = [
  { label: '起始', value: 'start' },
  { label: '居中', value: 'center' },
  { label: '末尾', value: 'end' },
  { label: '两端', value: 'between' },
  { label: '环绕', value: 'around' },
  { label: '均分', value: 'evenly' },
]
const alignOptions = [
  { label: '起始', value: 'start' },
  { label: '居中', value: 'center' },
  { label: '末尾', value: 'end' },
  { label: '拉伸', value: 'stretch' },
]
const textAlignOptions = [
  { label: '左对齐', value: 'left' },
  { label: '居中', value: 'center' },
  { label: '右对齐', value: 'right' },
]
const fontWeightOptions = [
  { label: '常规', value: 400 },
  { label: '中粗', value: 500 },
  { label: '加粗', value: 600 },
  { label: '特粗', value: 700 },
]
const overflowOptions = [
  { label: '可见', value: 'visible' },
  { label: '隐藏', value: 'hidden' },
  { label: '滚动', value: 'auto' },
]
const positionOptions = [
  { label: 'static', value: 'static' },
  { label: 'relative', value: 'relative' },
  { label: 'absolute', value: 'absolute' },
]

function textOf(key: keyof StyleSchema) {
  const value = baseStyle.value[key]
  return isNullish(value) ? '' : String(value)
}

function numberOf(key: keyof StyleSchema) {
  const value = baseStyle.value[key]
  return typeof value === 'number' ? value : undefined
}

function colorOf(key: keyof StyleSchema) {
  const value = String(baseStyle.value[key] ?? '')
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#ffffff'
}

function setStyle(patch: Partial<StyleSchema>) {
  if (scope.value === 'base') {
    if (single.value) {
      designer.updateStyle(primary.value.id, patch)
    } else {
      designer.updateNodes(
        props.nodes.map((n) => n.id),
        { style: patch },
        '批量修改样式'
      )
    }
    return
  }
  const node = primary.value
  const current = node.style?.responsive ?? {}
  const nextResponsive = {
    ...current,
    [scope.value]: { ...current[scope.value], ...patch },
  }
  designer.updateNode(
    node.id,
    { style: { responsive: nextResponsive } },
    { label: '修改断点样式', mergeKey: `bp:${scope.value}:${node.id}` }
  )
}

function setText(key: keyof StyleSchema, event: Event) {
  const value = (event.target as HTMLInputElement).value.trim()
  setStyle({ [key]: value === '' ? undefined : value } as Partial<StyleSchema>)
}

function setNumber(key: keyof StyleSchema, value: number | string | null) {
  const num = Number(value)
  setStyle({
    [key]:
      value === null || value === '' || !Number.isFinite(num) ? undefined : num,
  } as Partial<StyleSchema>)
}

function parseBoxSides(raw: string | undefined) {
  const parts = (raw ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { top: '', right: '', bottom: '', left: '' }
  if (parts.length === 1) {
    return { top: parts[0], right: parts[0], bottom: parts[0], left: parts[0] }
  }
  if (parts.length === 2) {
    return { top: parts[0], right: parts[1], bottom: parts[0], left: parts[1] }
  }
  if (parts.length === 3) {
    return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[1] }
  }
  return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[3] }
}

const marginSides = computed(() => parseBoxSides(baseStyle.value.margin))
const paddingSides = computed(() => parseBoxSides(baseStyle.value.padding))

function setBoxSide(
  prop: 'margin' | 'padding',
  sideIndex: 0 | 1 | 2 | 3,
  event: Event
) {
  const rawVal = (event.target as HTMLInputElement).value.trim()
  const normalized =
    rawVal === ''
      ? '0px'
      : /^\d+(\.\d+)?$/.test(rawVal)
        ? `${rawVal}px`
        : rawVal
  const current = prop === 'margin' ? marginSides.value : paddingSides.value
  const sides = [
    current.top || '0px',
    current.right || '0px',
    current.bottom || '0px',
    current.left || '0px',
  ]
  sides[sideIndex] = normalized
  const shorthand =
    sides[0] === sides[1] && sides[1] === sides[2] && sides[2] === sides[3]
      ? sides[0]
      : sides[0] === sides[2] && sides[1] === sides[3]
        ? `${sides[0]} ${sides[1]}`
        : sides.join(' ')
  setStyle({ [prop]: shorthand } as Partial<StyleSchema>)
}

function setColor(key: keyof StyleSchema, event: Event) {
  setStyle({
    [key]: (event.target as HTMLInputElement).value,
  } as Partial<StyleSchema>)
}
</script>

<style scoped lang="less">
.lc-style-row {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;

  & > span:first-child {
    flex: none;
    width: 68px;
    font-size: 12px;
    color: rgb(var(--w-text-secondary));
  }

  & > :last-child {
    flex: 1;
    min-width: 0;
  }

  &.is-switch > :last-child {
    flex: none;
    margin-left: auto;
  }
}

.lc-style-cell {
  display: grid;
  gap: 4px;

  & > span:first-child {
    font-size: 11px;
    color: rgb(var(--w-text-secondary));
  }
}

.lc-box-model {
  position: relative;
  padding: 22px 34px;
  background: rgb(var(--w-color-warning) / 10%);
  border: 1px dashed rgb(var(--w-color-warning) / 45%);
  border-radius: 7px;
}

.lc-box-model__inner {
  position: relative;
  padding: 22px 34px;
  background: rgb(var(--w-color-success) / 10%);
  border: 1px solid rgb(var(--w-color-success) / 45%);
  border-radius: 5px;
}

.lc-box-model__core {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  font-size: 10px;
  color: rgb(var(--w-color-primary));
  background: rgb(var(--w-color-primary) / 10%);
  border: 1px solid rgb(var(--w-color-primary) / 30%);
  border-radius: 4px;
}

.lc-box-model__tag {
  position: absolute;
  top: 2px;
  left: 6px;
  font-size: 9px;
  font-weight: 600;
  color: rgb(var(--w-text-muted));
  letter-spacing: 0.04em;
  pointer-events: none;
}

.lc-box-input {
  position: absolute;
  width: 34px;
  height: 18px;
  padding: 0 2px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  color: rgb(var(--w-text-main));
  text-align: center;
  outline: none;
  background: rgb(var(--w-bg-container) / 85%);
  border: 1px solid transparent;
  border-radius: 3px;

  &:hover,
  &:focus {
    background: rgb(var(--w-bg-container));
    border-color: rgb(var(--w-color-primary));
  }

  &.is-top {
    top: 2px;
    left: 50%;
    transform: translateX(-50%);
  }

  &.is-bottom {
    bottom: 2px;
    left: 50%;
    transform: translateX(-50%);
  }

  &.is-left {
    top: 50%;
    left: 2px;
    transform: translateY(-50%);
  }

  &.is-right {
    top: 50%;
    right: 2px;
    transform: translateY(-50%);
  }
}
</style>
