import {
  AutoComplete,
  Cascader,
  Checkbox,
  CheckboxGroup,
  ColorPicker,
  DatePicker,
  DateRangePicker,
  Input,
  InputNumber,
  InputPassword,
  InputSearch,
  Mentions,
  Radio,
  RadioGroup,
  Rate,
  Segmented,
  Select,
  Slider,
  Switch,
  TextArea,
  TimePicker,
  TimeRangePicker,
  TreeSelect,
  Upload,
} from 'antdv-next'
import type { Component } from 'vue'

/**
 * 内置控件描述
 */
export interface FormBuilderControl {
  /**
   * @desc 控件组件
   */
  component: Component

  /**
   * @desc 双向绑定属性名
   * @default 'value'
   */
  valueProp?: string
}

export const COMPONENTS = {
  input: { component: Input },
  textarea: { component: TextArea },
  password: { component: InputPassword },
  inputSearch: { component: InputSearch },
  inputNumber: { component: InputNumber },
  autoComplete: { component: AutoComplete },
  select: { component: Select },
  cascader: { component: Cascader },
  treeSelect: { component: TreeSelect },
  date: { component: DatePicker },
  datePicker: { component: DatePicker },
  dateRange: { component: DateRangePicker },
  time: { component: TimePicker },
  timeRange: { component: TimeRangePicker },
  checkbox: { component: Checkbox, valueProp: 'checked' },
  checkboxGroup: { component: CheckboxGroup },
  radio: { component: Radio, valueProp: 'checked' },
  radioGroup: { component: RadioGroup },
  switch: { component: Switch, valueProp: 'checked' },
  slider: { component: Slider },
  rate: { component: Rate },
  mentions: { component: Mentions },
  segmented: { component: Segmented },
  colorPicker: { component: ColorPicker },
  upload: { component: Upload, valueProp: 'fileList' },
} satisfies Record<string, FormBuilderControl>
