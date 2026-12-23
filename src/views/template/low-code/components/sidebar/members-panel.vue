<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden">
    <div
      class="shrink-0 flex-between-center border-0 b-b-1-secondary px-10 py-8"
    >
      <span class="text-12px text-main font-600">
        协作成员 ({{ designer.members.value.length }})
      </span>
      <a-button size="small" type="primary" @click="addOpen = true">
        <template #icon><Icon name="i-lucide:user-plus" :size="12" /></template>
        邀请
      </a-button>
    </div>

    <div class="min-h-0 flex-1 w-full overflow-hidden">
      <Scrollbar class="h-full" :classes="{ wrap: 'overflow-x-hidden!' }">
        <div class="flex flex-col gap-12 p-10 w-full min-w-0 box-border">
          <!-- 成员列表 -->
          <div class="flex flex-col gap-6 min-w-0 w-full">
            <div
              v-for="member in designer.members.value"
              :key="member.id"
              class="min-w-0 w-full box-border overflow-hidden rounded-8 b-1-secondary bg-container p-9"
            >
              <div class="flex-between-center gap-6">
                <div class="flex-y-center min-w-0 gap-8">
                  <span
                    class="size-26 flex-center shrink-0 rounded-full bg-primary/12 text-11px text-primary font-600"
                  >
                    {{ member.name.slice(0, 1) }}
                  </span>
                  <div class="min-w-0">
                    <div class="truncate text-12px text-main font-600">
                      {{ member.name }}
                    </div>
                    <div class="truncate text-10px text-muted">
                      {{ member.email }}
                    </div>
                  </div>
                </div>
                <button
                  v-if="member.role !== 'owner'"
                  class="toolbar-icon-button-sm"
                  type="button"
                  title="移除成员"
                  @click="removeMember(member.id)"
                >
                  <Icon name="i-lucide:x" :size="12" />
                </button>
              </div>
              <div class="mt-8 flex-between-center">
                <span class="text-10px text-muted">协作角色</span>
                <a-select
                  :value="member.role"
                  size="small"
                  class="w-108px"
                  :disabled="member.role === 'owner'"
                  :options="roleOptions"
                  @change="updateRole(member.id, String($event) as MemberRole)"
                />
              </div>
            </div>
          </div>

          <!-- 当前页面访问权限 -->
          <section class="grid gap-8 border-0 b-t-1-secondary pt-10">
            <div>
              <div class="text-12px text-main font-600">页面访问角色控制</div>
              <div class="mt-2 text-11px text-muted">
                限定可访问「{{
                  designer.activePageMeta.value.name
                }}」的运行角色（留空表示全部可访问）
              </div>
            </div>
            <a-select
              mode="multiple"
              :value="currentPageRoles"
              placeholder="留空即允许所有角色访问"
              :options="rbacRoleOptions"
              allow-clear
              @change="setPageRoles"
            />
          </section>
        </div>
      </Scrollbar>
    </div>

    <a-modal
      v-model:open="addOpen"
      title="添加页面协作成员"
      :width="420"
      ok-text="添加"
      cancel-text="取消"
      @ok="addMember"
    >
      <div class="grid gap-10 py-6">
        <label class="grid gap-4">
          <span class="text-xs text-secondary">成员姓名</span>
          <a-input v-model:value="form.name" placeholder="例如：陈产品" />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">邮箱 / 账号</span>
          <a-input v-model:value="form.email" placeholder="chen@company.com" />
        </label>
        <label class="grid gap-4">
          <span class="text-xs text-secondary">协作权限</span>
          <a-select v-model:value="form.role" :options="roleOptions" />
        </label>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { message } from 'antdv-next'
import { computed, reactive, shallowRef } from 'vue'
import { Icon } from '@/components'
import { Scrollbar } from '@wuhu-vue-ui/scrollbar'

import { createNodeId } from '../../core'
import type { MemberRole, MemberSchema } from '../../core'
import { useDesignerContext } from '../../hooks'

const designer = useDesignerContext()
const addOpen = shallowRef(false)
const form = reactive({
  name: '',
  email: '',
  role: 'developer' as MemberRole,
})

const roleOptions = [
  { label: '所有者 (Owner)', value: 'owner' },
  { label: '开发者 (Dev)', value: 'developer' },
  { label: '只读访客 (Viewer)', value: 'viewer' },
]

const rbacRoleOptions = computed(() => {
  const roles = designer.permissions.value.roles ?? []
  const list = roles.map((r) => ({ label: r.name, value: r.id }))
  if (!list.some((r) => r.value === 'admin')) {
    list.unshift({ label: '管理员 (admin)', value: 'admin' })
  }
  return list
})

const currentPageRoles = computed(
  () => designer.permissions.value.pages?.[designer.activePageId.value] ?? []
)

function addMember() {
  const name = form.name.trim()
  const email = form.email.trim()
  if (!name || !email) {
    message.warning('请填写成员姓名与邮箱')
    return
  }
  const member: MemberSchema = {
    id: createNodeId('mem'),
    name,
    email,
    role: form.role,
    joinedAt: Date.now(),
  }
  designer.updateMembers([...designer.members.value, member], '邀请协作成员')
  form.name = ''
  form.email = ''
  form.role = 'developer'
  addOpen.value = false
  message.success(`已添加协作成员 ${name}`)
}

function updateRole(id: string, role: MemberRole) {
  designer.updateMembers(
    designer.members.value.map((m) => (m.id === id ? { ...m, role } : m)),
    '修改成员角色'
  )
}

function removeMember(id: string) {
  designer.updateMembers(
    designer.members.value.filter((m) => m.id !== id),
    '移除协作成员'
  )
}

function setPageRoles(value: unknown) {
  const roles = Array.isArray(value) ? value.map(String) : []
  const prevPages = { ...designer.permissions.value.pages }
  if (roles.length) {
    prevPages[designer.activePageId.value] = roles
  } else {
    delete prevPages[designer.activePageId.value]
  }
  designer.updatePermissions(
    { ...designer.permissions.value, pages: prevPages },
    '更新页面访问权限'
  )
}
</script>
