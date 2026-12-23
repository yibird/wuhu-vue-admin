<template>
  <div class="grid gap-12">
    <div class="flex-y-center gap-8 border-0 b-b-1-secondary pb-10">
      <span
        class="size-28 flex-center shrink-0 rounded-7"
        :style="{ background: `${meta.accent}18`, color: meta.accent }"
      >
        <Icon :name="meta.icon" :size="15" />
      </span>
      <div class="min-w-0 flex-1">
        <div class="text-13px text-main font-600">{{ meta.label }}</div>
        <div class="truncate text-11px text-muted">{{ meta.description }}</div>
      </div>
    </div>

    <label class="grid gap-4">
      <span class="text-xs text-secondary">节点标题</span>
      <a-input
        :value="node.title ?? ''"
        :placeholder="meta.label"
        @change="setTitle(($event.target as HTMLInputElement).value)"
      />
    </label>

    <div class="flex-between-center">
      <span class="text-xs text-secondary">启用节点</span>
      <a-switch
        :checked="node.enabled !== false"
        @change="emits('update', { ...node, enabled: Boolean($event) })"
      />
    </div>

    <div class="border-0 b-t-1-secondary pt-10 grid gap-10">
      <!-- 请求接口 -->
      <template v-if="node.type === 'requestApi'">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">目标查询 / 接口</span>
          <a-select
            :value="String(cfg.queryId ?? '') || undefined"
            placeholder="选择接口查询"
            :options="queryOptions"
            show-search
            option-filter-prop="label"
            @change="setConfig('queryId', $event ?? '')"
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">动态入参（JSON 或表达式）</span>
          <a-textarea
            :value="String(cfg.params ?? '')"
            :rows="3"
            class="font-mono text-12px"
            placeholder='例如 {"id": "{{$event.record.id}}"}'
            @change="
              setConfig('params', ($event.target as HTMLTextAreaElement).value)
            "
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">结果写入变量（可选）</span>
          <a-select
            :value="String(cfg.assignVariable ?? '') || undefined"
            placeholder="不写入（仍可通过 $prev 获取）"
            allow-clear
            :options="variableOptions"
            @change="setConfig('assignVariable', $event ?? '')"
          />
        </label>
      </template>

      <!-- 变量赋值 -->
      <template v-else-if="node.type === 'setVariable'">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">目标变量</span>
          <a-select
            :value="String(cfg.name ?? '') || undefined"
            placeholder="选择已有变量"
            :options="variableOptions"
            show-search
            option-filter-prop="label"
            @change="setConfig('name', $event ?? '')"
          />
        </label>
        <div class="flex-between-center">
          <span class="text-xs text-secondary">按表达式求值</span>
          <a-switch
            :checked="Boolean(cfg.isExpression)"
            @change="setConfig('isExpression', Boolean($event))"
          />
        </div>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">
            <template v-if="cfg.isExpression">表达式</template>
            <template v-else
              >静态值（支持 &#123;&#123;表达式&#125;&#125;）</template
            >
          </span>
          <a-textarea
            :value="String(cfg.value ?? '')"
            :rows="3"
            class="font-mono text-12px"
            :placeholder="
              cfg.isExpression
                ? '例如 $event.record 或 variables.count + 1'
                : '输入值或 {{$prev}}'
            "
            @change="
              setConfig('value', ($event.target as HTMLTextAreaElement).value)
            "
          />
        </label>
      </template>

      <!-- 条件判断 -->
      <template v-else-if="node.type === 'condition'">
        <div class="flex-between-center">
          <span class="text-xs text-secondary">判断模式</span>
          <a-segmented
            :value="String(cfg.mode ?? 'expression')"
            :options="[
              { label: '表达式', value: 'expression' },
              { label: '字段比较', value: 'compare' },
            ]"
            @change="setConfig('mode', String($event))"
          />
        </div>
        <label v-if="cfg.mode !== 'compare'" class="grid gap-4">
          <span class="text-xs text-secondary">条件表达式</span>
          <a-textarea
            :value="String(cfg.expression ?? '')"
            :rows="3"
            class="font-mono text-12px"
            placeholder="例如 $event.action === 'delete' 或 variables.count > 0"
            @change="
              setConfig(
                'expression',
                ($event.target as HTMLTextAreaElement).value
              )
            "
          />
        </label>
        <template v-else>
          <label class="grid gap-4">
            <span class="text-xs text-secondary">左值表达式</span>
            <a-input
              :value="String(cfg.left ?? '')"
              class="font-mono text-12px"
              placeholder="如 variables.status 或 $event.action"
              @change="
                setConfig('left', ($event.target as HTMLInputElement).value)
              "
            />
          </label>
          <label class="grid gap-4">
            <span class="text-xs text-secondary">比较运算符</span>
            <a-select
              :value="String(cfg.operator ?? 'eq')"
              :options="operatorOptions"
              @change="setConfig('operator', String($event))"
            />
          </label>
          <label
            v-if="cfg.operator !== 'truthy' && cfg.operator !== 'falsy'"
            class="grid gap-4"
          >
            <span class="text-xs text-secondary">比较目标值</span>
            <a-input
              :value="String(cfg.right ?? '')"
              placeholder="支持 {{表达式}}"
              @change="
                setConfig('right', ($event.target as HTMLInputElement).value)
              "
            />
          </label>
        </template>
      </template>

      <!-- 组件方法 -->
      <template v-else-if="node.type === 'componentMethod'">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">目标画布组件</span>
          <a-select
            :value="String(cfg.targetNodeId ?? '') || undefined"
            placeholder="选择当前页面上的组件"
            :options="canvasNodeOptions"
            show-search
            option-filter-prop="label"
            @change="onSelectTargetNode(String($event ?? ''))"
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">调用方法</span>
          <a-select
            :value="String(cfg.method ?? '') || undefined"
            placeholder="选择组件方法"
            :options="targetMethodOptions"
            @change="setConfig('method', String($event ?? ''))"
          />
        </label>
        <template v-if="activeMethodSpec?.hasArg">
          <div class="flex-between-center">
            <span class="text-xs text-secondary">参数按表达式求值</span>
            <a-switch
              :checked="Boolean(cfg.isExpression)"
              @change="setConfig('isExpression', Boolean($event))"
            />
          </div>
          <label class="grid gap-4">
            <span class="text-xs text-secondary">方法参数</span>
            <a-textarea
              :value="String(cfg.arg ?? '')"
              :rows="3"
              class="font-mono text-12px"
              :placeholder="activeMethodSpec.argPlaceholder || '输入参数'"
              @change="
                setConfig('arg', ($event.target as HTMLTextAreaElement).value)
              "
            />
          </label>
        </template>
      </template>

      <!-- 二次确认弹窗 -->
      <template v-else-if="node.type === 'confirm'">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">弹窗标题</span>
          <a-input
            :value="String(cfg.title ?? '')"
            placeholder="支持 {{$event.record.name}} 插值"
            @change="
              setConfig('title', ($event.target as HTMLInputElement).value)
            "
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">提示内容</span>
          <a-textarea
            :value="String(cfg.content ?? '')"
            :rows="3"
            @change="
              setConfig('content', ($event.target as HTMLTextAreaElement).value)
            "
          />
        </label>
        <div class="grid grid-cols-2 gap-8">
          <label class="grid gap-4">
            <span class="text-xs text-secondary">确定文案</span>
            <a-input
              :value="String(cfg.okText ?? '确认')"
              @change="
                setConfig('okText', ($event.target as HTMLInputElement).value)
              "
            />
          </label>
          <label class="grid gap-4">
            <span class="text-xs text-secondary">取消文案</span>
            <a-input
              :value="String(cfg.cancelText ?? '取消')"
              @change="
                setConfig(
                  'cancelText',
                  ($event.target as HTMLInputElement).value
                )
              "
            />
          </label>
        </div>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">确认按钮风格</span>
          <a-select
            :value="String(cfg.okType ?? 'primary')"
            :options="[
              { label: '主题色', value: 'primary' },
              { label: '危险红色', value: 'danger' },
            ]"
            @change="setConfig('okType', String($event))"
          />
        </label>
      </template>

      <!-- 全局提示 -->
      <template v-else-if="node.type === 'showMessage'">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">提示类型</span>
          <a-select
            :value="String(cfg.type ?? 'success')"
            :options="messageTypeOptions"
            @change="setConfig('type', String($event))"
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary"
            >提示文案（支持 &#123;&#123;表达式&#125;&#125;）</span
          >
          <a-textarea
            :value="String(cfg.content ?? '')"
            :rows="3"
            @change="
              setConfig('content', ($event.target as HTMLTextAreaElement).value)
            "
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">持续时长（秒）</span>
          <a-input-number
            :value="Number(cfg.duration ?? 2)"
            :min="1"
            :max="15"
            class="w-full"
            @change="setConfig('duration', Number($event ?? 2))"
          />
        </label>
      </template>

      <!-- 通知提醒 -->
      <template v-else-if="node.type === 'showNotification'">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">通知级别</span>
          <a-select
            :value="String(cfg.type ?? 'info')"
            :options="messageTypeOptions"
            @change="setConfig('type', String($event))"
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">通知标题</span>
          <a-input
            :value="String(cfg.title ?? '')"
            @change="
              setConfig('title', ($event.target as HTMLInputElement).value)
            "
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">通知描述</span>
          <a-textarea
            :value="String(cfg.description ?? '')"
            :rows="3"
            @change="
              setConfig(
                'description',
                ($event.target as HTMLTextAreaElement).value
              )
            "
          />
        </label>
      </template>

      <!-- 页面跳转 -->
      <template v-else-if="node.type === 'navigate'">
        <div class="flex-between-center">
          <span class="text-xs text-secondary">跳转方式</span>
          <a-segmented
            :value="String(cfg.mode ?? 'page')"
            :options="[
              { label: '应用内页面', value: 'page' },
              { label: '路由路径', value: 'path' },
            ]"
            @change="setConfig('mode', String($event))"
          />
        </div>
        <label v-if="cfg.mode !== 'path'" class="grid gap-4">
          <span class="text-xs text-secondary">目标低代码页面</span>
          <a-select
            :value="String(cfg.pageId ?? '') || undefined"
            placeholder="选择应用内页面"
            :options="pageOptions"
            @change="setConfig('pageId', String($event ?? ''))"
          />
        </label>
        <label v-else class="grid gap-4">
          <span class="text-xs text-secondary">目标路由路径</span>
          <a-input
            :value="String(cfg.path ?? '')"
            placeholder="/dashboard"
            @change="
              setConfig('path', ($event.target as HTMLInputElement).value)
            "
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">附带参数（JSON，可选）</span>
          <a-textarea
            :value="String(cfg.query ?? '')"
            :rows="2"
            class="font-mono text-12px"
            placeholder='{"id": "{{$event.record.id}}"}'
            @change="
              setConfig('query', ($event.target as HTMLTextAreaElement).value)
            "
          />
        </label>
      </template>

      <!-- 打开外链 -->
      <template v-else-if="node.type === 'openUrl'">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">外部链接地址</span>
          <a-input
            :value="String(cfg.url ?? '')"
            placeholder="https://docs.marsview.com.cn/"
            @change="
              setConfig('url', ($event.target as HTMLInputElement).value)
            "
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">打开窗口</span>
          <a-select
            :value="String(cfg.target ?? '_blank')"
            :options="[
              { label: '新标签页 (_blank)', value: '_blank' },
              { label: '当前页 (_self)', value: '_self' },
            ]"
            @change="setConfig('target', String($event))"
          />
        </label>
      </template>

      <!-- 延时 -->
      <template v-else-if="node.type === 'delay'">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">等待时间（毫秒）</span>
          <a-input-number
            :value="Number(cfg.ms ?? 500)"
            :min="50"
            :max="30000"
            :step="100"
            class="w-full"
            @change="setConfig('ms', Number($event ?? 500))"
          />
        </label>
      </template>

      <!-- 表达式运算 -->
      <template v-else-if="node.type === 'runScript'">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">安全沙箱表达式</span>
          <a-textarea
            :value="String(cfg.expression ?? '')"
            :rows="4"
            class="font-mono text-12px"
            placeholder="例如 ($prev || []).length 或 variables.count + 1"
            @change="
              setConfig(
                'expression',
                ($event.target as HTMLTextAreaElement).value
              )
            "
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">将结果存入变量（可选）</span>
          <a-select
            :value="String(cfg.assignVariable ?? '') || undefined"
            allow-clear
            placeholder="可选，结果同时写入 $prev"
            :options="variableOptions"
            @change="setConfig('assignVariable', $event ?? '')"
          />
        </label>
      </template>

      <!-- 复制文本 -->
      <template v-else-if="node.type === 'copy'">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">复制内容</span>
          <a-textarea
            :value="String(cfg.text ?? '')"
            :rows="3"
            placeholder="支持 {{$event.record.id}}"
            @change="
              setConfig('text', ($event.target as HTMLTextAreaElement).value)
            "
          />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">成功提示</span>
          <a-input
            :value="String(cfg.tip ?? '已复制到剪贴板')"
            @change="
              setConfig('tip', ($event.target as HTMLInputElement).value)
            "
          />
        </label>
      </template>

      <!-- 刷新页面数据 -->
      <template v-else-if="node.type === 'reloadPage'">
        <div class="rounded-6 bg-secondary p-10 text-12px text-secondary">
          执行此节点时将重新触发当前应用中所有触发方式为「页面加载」的接口查询。
        </div>
      </template>
    </div>

    <!-- 快捷上下文提示 -->
    <div
      class="rounded-6 bg-secondary/70 p-8 text-11px text-muted leading-relaxed"
    >
      <div class="mb-3 font-600 text-secondary">可用上下文变量</div>
      <div>
        <code class="text-primary">$event</code> 触发事件负载 ·
        <code class="text-primary">$prev</code> 上一节点结果 ·
        <code class="text-primary">variables.*</code> 页面变量 ·
        <code class="text-primary">queries.*</code> 接口响应 ·
        <code class="text-primary">user.*</code> 当前用户
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/icon'

import { componentRegistry, getEventFlowNodeMeta } from '../../core'
import type { ComponentMethodField, EventFlowNode } from '../../core'
import { useDesignerContext } from '../../hooks'

const props = defineProps<{
  node: EventFlowNode
}>()

const emits = defineEmits<{
  update: [node: EventFlowNode]
}>()

const designer = useDesignerContext()

const meta = computed(() => getEventFlowNodeMeta(props.node.type))
const cfg = computed(() => props.node.config ?? {})

const UNIVERSAL_METHODS: ComponentMethodField[] = [
  { name: 'show', label: '显示组件 (show)' },
  { name: 'hide', label: '隐藏组件 (hide)' },
  { name: 'enable', label: '启用组件 (enable)' },
  { name: 'disable', label: '禁用组件 (disable)' },
]

const queryOptions = computed(() =>
  designer.queries.value.map((q) => ({
    label: `${q.name} (${q.id})`,
    value: q.id,
  }))
)

const variableOptions = computed(() =>
  designer.variables.value.map((v) => ({
    label: `${v.name} (${v.type})`,
    value: v.name,
  }))
)

const pageOptions = computed(() =>
  designer.pagesMeta.value.map((p) => ({
    label: `${p.name} (${p.path})`,
    value: p.id,
  }))
)

const canvasNodes = computed(() => {
  const doc = designer.activeDoc.value
  doc.structureVersion.value
  const list: { id: string; label: string; type: string }[] = []
  doc.walk((item) => {
    const def = componentRegistry.getDefinition(item.type)
    list.push({
      id: item.id,
      type: item.type,
      label: `${item.name || def?.title || item.type} [${item.type}]`,
    })
  })
  return list
})

const canvasNodeOptions = computed(() =>
  canvasNodes.value.map((n) => ({ label: n.label, value: n.id }))
)

const targetMethodSpecs = computed<ComponentMethodField[]>(() => {
  const targetId = String(cfg.value.targetNodeId ?? '')
  const hit = canvasNodes.value.find((n) => n.id === targetId)
  const own = hit
    ? (componentRegistry.getDefinition(hit.type)?.methods ?? [])
    : []
  return [...own, ...UNIVERSAL_METHODS]
})

const targetMethodOptions = computed(() =>
  targetMethodSpecs.value.map((m) => ({
    label: m.label,
    value: m.name,
  }))
)

const activeMethodSpec = computed(() =>
  targetMethodSpecs.value.find((m) => m.name === String(cfg.value.method ?? ''))
)

const operatorOptions = [
  { label: '等于 (===)', value: 'eq' },
  { label: '不等于 (!==)', value: 'neq' },
  { label: '大于 (>)', value: 'gt' },
  { label: '大于等于 (>=)', value: 'gte' },
  { label: '小于 (<)', value: 'lt' },
  { label: '小于等于 (<=)', value: 'lte' },
  { label: '包含 (includes)', value: 'contains' },
  { label: '为真 (truthy)', value: 'truthy' },
  { label: '为空/假 (falsy)', value: 'falsy' },
]

const messageTypeOptions = [
  { label: '成功 (success)', value: 'success' },
  { label: '信息 (info)', value: 'info' },
  { label: '警告 (warning)', value: 'warning' },
  { label: '错误 (error)', value: 'error' },
]

function setTitle(title: string) {
  emits('update', { ...props.node, title })
}

function setConfig(key: string, value: unknown) {
  emits('update', {
    ...props.node,
    config: { ...props.node.config, [key]: value },
  })
}

function onSelectTargetNode(targetId: string) {
  const hit = canvasNodes.value.find((n) => n.id === targetId)
  const own = hit
    ? (componentRegistry.getDefinition(hit.type)?.methods ?? [])
    : []
  const defaultMethod = own[0]?.name ?? 'show'
  emits('update', {
    ...props.node,
    config: {
      ...props.node.config,
      targetNodeId: targetId,
      method: defaultMethod,
    },
  })
}
</script>
