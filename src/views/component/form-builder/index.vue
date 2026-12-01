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
            />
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
  FormBuilder,
  type FormBuilderItem,
  type FormBuilderInstance,
} from '@/components/form-builder'

const formInstance = ref<FormBuilderInstance>()
/** 演示字段:覆盖输入、选择、单选、日期、开关 */
function createDefaultItems(): FormBuilderItem[] {
  return [
    {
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
    },
    {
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
    },
    {
      name: 'position',
      label: '职级',
      grid: { span: 8 },
      component: {
        type: 'radioGroup',
        props: {
          placeholder: '请选择职级',
          class: 'w-full',
          options: [
            { label: 'P5', value: 'p5' },
            { label: 'P6', value: 'p6' },
          ],
        },
      },
    },
    {
      name: 'hiredDate',
      label: '入职日期',
      grid: { span: 8 },
      component: {
        type: 'datePicker',
        props: {
          placeholder: '请选择日期',
        },
      },
    },
    {
      name: 'isEnabled',
      grid: { span: 8 },
      label: '是否启用',
      component: { type: 'switch', props: {} },
    },
  ]
}

const formItems = shallowRef<FormBuilderItem[]>(createDefaultItems())
const formModel = ref({
  name: '111111',
  department: '',
  position: '',
  hiredDate: '',
  isEnabled: true,
})
</script>
