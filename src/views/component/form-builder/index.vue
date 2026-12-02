<template>
  <View :full="true" :padding="false" class="bg-page">
    <div
      class="h-full min-h-full w-full overflow-x-hidden overflow-y-auto p-16 md:p-20"
    >
      <section
        class="mx-auto max-w-1280 rounded-8 b-1-muted bg-container p-16 shadow-xs md:p-20"
      >
        <header
          class="mb-16 flex flex-wrap items-start justify-between gap-12 b-b-1-muted pb-14"
        >
          <div class="min-w-0">
            <h1 class="m-0 text-xl text-main font-600">FormBuilder</h1>
            <p class="mb-0 mt-6 text-sm leading-22 text-secondary">
              可视化编排字段，实时生成 FormPlus schema 并渲染预览表单。
            </p>
          </div>
          <a-tag color="blue">src/components/form-builder</a-tag>
        </header>

        <div class="grid gap-16 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <a-card title="字段编排" size="small">
            <FormBuilder
              ref="formInstance"
              :items="formItems"
              v-model:model="formModel"
            >
              <template #field-avatar="{ value, setValue }">
                <a-input
                  :value="String(value ?? '')"
                  placeholder="插槽渲染:请输入头像地址"
                  @update:value="setValue"
                >
                  <template #prefix>
                    <Icon name="i-lucide:image" />
                  </template>
                </a-input>
              </template>
            </FormBuilder>
          </a-card>
          <pre style="margin: 0">{{ JSON.stringify(formModel, null, 2) }}</pre>
        </div>

        <div
          class="mt-10 grid gap-16 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
        >
          <a-card title="搜索表单" size="small">
            <FormBuilder
              ref="formInstance"
              :grid="{ gutter: [0, 10] }"
              :items="formItems"
              layout="inline"
              v-model:model="formModel"
            />
          </a-card>
          <pre style="margin: 0">{{ JSON.stringify(formModel, null, 2) }}</pre>
        </div>
      </section>
    </div>
  </View>
</template>

<script setup lang="ts">
import {
  defineFormBuilderItem,
  FormBuilder,
  registerComponent,
  type FormBuilderItem,
  type FormBuilderInstance,
} from '@/components/form-builder'
import RatingInput from './components/rating-input.vue'

registerComponent('rating', RatingInput)

const formInstance = ref<FormBuilderInstance>()
/**
 * 演示字段
 *
 * defineFormBuilderItem 会保留 type 字面量,从而按控件类型校验 props。
 */
function createDefaultItems(): FormBuilderItem[] {
  return [
    defineFormBuilderItem({
      name: 'name',
      label: '姓名',
      component: {
        type: 'input',
        props: {
          class: 'w-full!',
          placeholder: '请输入姓名',
        },
      },
      grid: { span: 8 },
      required: true,
    }),
    defineFormBuilderItem({
      name: 'department',
      label: '部门',
      grid: { span: 8 },
      component: {
        type: 'select',
        props: {
          placeholder: '请选择部门',
          class: 'w-full!',
          options: [
            { label: '研发中心', value: 'rd' },
            { label: '产品中心', value: 'product' },
            { label: '运营中心', value: 'operation' },
          ],
          onChange: (value: string | null) => {
            if (value === 'product') {
              formInstance.value?.setComponentProps('position', {
                disabled: true,
              })
            }
          },
        },
      },
      required: true,
    }),
    defineFormBuilderItem({
      name: 'position',
      label: '职级',
      grid: { span: 8 },
      component: {
        type: 'radioGroup',
        props: {
          class: 'w-full',
          options: [
            { label: 'P5', value: 'p5' },
            { label: 'P6', value: 'p6' },
          ],
        },
      },
    }),
    defineFormBuilderItem({
      name: 'hiredDate',
      label: '入职日期',
      grid: { span: 8 },
      component: {
        type: 'datePicker',
        props: {
          placeholder: '请选择日期',
        },
      },
    }),
    defineFormBuilderItem({
      name: 'isEnabled',
      grid: { span: 8 },
      label: '是否启用',
      component: { type: 'switch', props: {} },
    }),
    defineFormBuilderItem({
      name: 'age',
      label: '年龄',
      grid: { span: 8 },
      component: {
        type: 'inputNumber',
        props: { class: 'w-full', max: 120, min: 0 },
      },
    }),
    defineFormBuilderItem({
      name: 'skills',
      label: '技能',
      grid: { span: 16 },
      component: {
        type: 'checkboxGroup',
        props: {
          options: [
            { label: 'Vue', value: 'vue' },
            { label: 'TypeScript', value: 'ts' },
            { label: 'Node.js', value: 'node' },
          ],
        },
      },
    }),
    defineFormBuilderItem({
      name: 'period',
      label: '有效期',
      grid: { span: 8 },
      component: { type: 'dateRange' },
    }),
    defineFormBuilderItem({
      name: 'score',
      grid: { span: 8 },
      label: '服务评分',
      component: { type: 'rating' },
    }),
    defineFormBuilderItem({
      name: 'avatarUrl',
      grid: { span: 16 },
      label: '头像地址',
      slot: 'avatar',
      component: {
        type: 'input',
        props: {
          placeholder: '请输入头像地址',
        },
      },
    }),
    defineFormBuilderItem({
      name: 'remark',
      label: '备注',
      grid: { span: 24 },
      component: {
        type: 'textarea',
        props: { placeholder: '请输入备注', rows: 3 },
      },
    }),
  ]
}

const formItems = shallowRef<FormBuilderItem[]>(createDefaultItems())
const formModel = ref({
  name: '111111',
  department: '',
  position: '',
  hiredDate: '',
  isEnabled: true,
  age: 18,
  skills: [] as string[],
  period: null,
  score: 0,
  avatarUrl: '',
  remark: '',
})
</script>
