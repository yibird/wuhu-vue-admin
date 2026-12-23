import type { IRoute } from './types'

export const routes: IRoute[] = [
  {
    name: 'index',
    path: '/',
    redirect: '/dashboard/analysis',
    component: () => import('@/layouts/index.vue'),
    children: [
      {
        name: 'externalLink',
        path: ':scheme(https?:)/:rest(.*)',
        component: () => import('@/layouts/content/components/iframe-view.vue'),
      },
      {
        // 兜底路由挂在布局下,未匹配的路径在内容区渲染 404,保留侧边栏与头部
        name: '404',
        path: ':catchAll(.*)',
        component: () => import('@/pages/exception/index.vue'),
        props: { type: 'notFound' },
        meta: { title: '页面不存在' },
      },
    ],
  },
  {
    name: 'login',
    path: '/login',
    component: () => import('@/pages/login/index.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    name: 'register',
    path: '/register',
    component: () => import('@/pages/register/index.vue'),
    meta: { public: true, title: '注册' },
  },
  {
    name: 'forbidden',
    path: '/403',
    component: () => import('@/pages/exception/index.vue'),
    props: { type: 'forbidden' },
  },
  {
    name: 'lowCodeRuntime',
    path: '/template/low-code/runtime',
    component: () => import('@/views/template/low-code/runtime/index.vue'),
    meta: { title: '低代码运行时' },
  },
]
