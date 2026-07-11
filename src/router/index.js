import { createRouter, createWebHashHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { useConfigStore } from '../stores/config.js'

// 路由配置
const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { public: true }  // 公开页面，无需登录
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('../views/RegisterView.vue'),
    meta: { public: true }  // 公开页面，无需登录
  },
  {
    path: '/',
    component: () => import('../layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },  // 需要登录的页面
    children: [
      { path: '', redirect: '/profile' },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('../views/ProfileView.vue'),
        meta: { roles: ['student', 'teacher', 'admin', 'superadmin'] }
      },
      {
        path: 'my-grades',
        name: 'my-grades',
        component: () => import('../views/student/MyGradesView.vue'),
        meta: { roles: ['student'] }  // 仅学生角色可访问
      },
      {
        path: 'teaching',
        name: 'teaching',
        component: () => import('../views/teacher/TeacherGradesView.vue'),
        meta: { roles: ['teacher'] }  // 仅教师角色可访问
      },
      {
        path: 'students',
        name: 'students',
        component: () => import('../views/admin/StudentManageView.vue'),
        meta: { roles: ['admin', 'superadmin'] }  // 管理员和超级管理员可访问
      },
      {
        path: 'classes',
        name: 'classes',
        component: () => import('../views/admin/ClassManageView.vue'),
        meta: { roles: ['admin', 'superadmin'] }
      },
      {
        path: 'teachers',
        name: 'teachers',
        component: () => import('../views/admin/TeacherManageView.vue'),
        meta: { roles: ['admin', 'superadmin'] }
      },
      {
        path: 'accounts',
        name: 'accounts',
        component: () => import('../views/admin/AccountManageView.vue'),
        meta: { roles: ['admin', 'superadmin'] }
      },
      {
        path: 'approve',
        name: 'approve',
        component: () => import('../views/admin/ApproveView.vue'),
        meta: { roles: ['admin', 'superadmin'] }
      },
      {
        path: 'messages',
        name: 'messages',
        component: () => import('../views/MessageView.vue'),
        meta: { roles: ['student', 'teacher', 'admin', 'superadmin'] }
      },
      {
        path: 'subjects',
        name: 'subjects',
        component: () => import('../views/admin/SubjectManageView.vue'),
        meta: { roles: ['admin', 'superadmin'] }
      },
      {
        path: 'admins',
        name: 'admins',
        component: () => import('../views/superadmin/AdminManageView.vue'),
        meta: { roles: ['superadmin'] }  // 仅超级管理员可访问
      },
      {
        path: 'settings',
        name: 'settings',
        component: () => import('../views/superadmin/SettingsView.vue'),
        meta: { roles: ['superadmin'] }  // 仅超级管理员可访问
      }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/login' }  // 404重定向到登录页
]

// 创建路由实例（导出供authCheck.js使用）
export const router = createRouter({
  history: createWebHashHistory(),
  routes
})

/**
 * 全局路由守卫
 * 负责：
 * 1. 已登录用户访问登录/注册页时重定向到对应角色的首页
 * 2. 未登录用户访问需要认证的页面时重定向到登录页
 * 3. 检查登录会话是否超时
 * 4. 验证用户角色是否有权限访问目标页面
 */
router.beforeEach((to, from) => {
  const auth = useAuthStore()
  const config = useConfigStore()

  // 已登录用户访问登录/注册页 -> 跳转到其角色默认首页
  if (to.meta.public) {
    if (auth.isAuthenticated && (to.name === 'login' || to.name === 'register')) {
      return auth.homeRouteForRole(auth.role)
    }
    return true
  }

  // 需要登录的页面
  if (to.meta.requiresAuth || to.matched.some((r) => r.meta.roles)) {
    if (!auth.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    // 检查登录超时（根据系统配置的最大登录时长）
    if (config.maxLoginDurationEnabled && auth.isSessionExpired(config.maxLoginDurationSeconds / 3600)) {
      auth.logout()
      return { name: 'login', query: { redirect: to.fullPath, timeout: 'true' } }
    }
  }

  // 角色权限校验
  const requiredRoles = to.matched.flatMap((r) => r.meta.roles || [])
  if (requiredRoles.length && !requiredRoles.includes(auth.role)) {
    return auth.homeRouteForRole(auth.role)
  }

  return true
})

export default router