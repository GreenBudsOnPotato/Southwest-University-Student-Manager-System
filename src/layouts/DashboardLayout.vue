<template>
  <a-layout style="min-height: 100vh">
    <a-layout-header style="position: sticky; top: 0; z-index: 100; padding: 0 24px">
      <a-row align="middle" justify="space-between" style="height: 100%">
        <a-col>
          <a-space>
            <img :src="logo" alt="校徽" style="height: 40px; width: 40px; border-radius: 4px" />
            <a-typography-title :level="4" style="color: #fff; margin: 0">
              西南大学学生成绩管理系统
            </a-typography-title>
          </a-space>
        </a-col>
        <a-col>
          <a-dropdown>
            <a-space style="color: #fff; cursor: pointer">
              <a-avatar>
                <template #icon><user-outlined /></template>
              </a-avatar>
              <span>{{ displayName }}</span>
              <a-tag :color="roleTagColor">{{ roleLabel }}</a-tag>
            </a-space>
            <template #overlay>
              <a-menu @click="handleMenuClick">
                <a-menu-item key="profile">
                  <user-outlined /> 个人信息
                </a-menu-item>
                <a-menu-item key="logout">
                  <logout-outlined /> 退出登录
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </a-col>
      </a-row>
    </a-layout-header>

    <a-layout>
      <a-layout-sider
        v-model:collapsed="collapsed"
        collapsible
        breakpoint="lg"
        style="position: sticky; top: 64px; height: calc(100vh - 64px); overflow: auto"
      >
        <a-menu
          :selected-keys="[activeKey]"
          mode="inline"
          theme="dark"
          @click="handleNavClick"
        >
          <a-menu-item v-for="item in menuItems" :key="item.key">
            <component :is="item.icon" />
            <span>{{ item.label }}</span>
            <a-badge
              v-if="item.key === 'messages' && unreadCount > 0"
              :count="unreadCount"
              :overflow-count="99"
              style="background: #f5222d; border-radius: 6px; font-size: 10px"
            />
            <a-badge
              v-if="item.key === 'approve' && pendingApproveCount > 0"
              :count="pendingApproveCount"
              :overflow-count="99"
              style="background: #f5222d; border-radius: 6px; font-size: 10px"
            />
          </a-menu-item>
        </a-menu>
      </a-layout-sider>

      <a-layout style="padding: 24px">
        <a-layout-content>
          <router-view />
        </a-layout-content>

        <a-layout-footer style="text-align: center; background: transparent">
          西南大学学生成绩管理系统 ©2026 · 基于 Vue 3 + Ant Design Vue + Pinia + Vue Router<br />
          ©1916-2026 <a href="https://swu.edu.cn">西南大学</a> 版权所有.
        </a-layout-footer>
      </a-layout>
    </a-layout>
  </a-layout>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  UserOutlined,
  LogoutOutlined,
  ProfileOutlined,
  TeamOutlined,
  BookOutlined,
  ApartmentOutlined,
  SolutionOutlined,
  CrownOutlined,
  KeyOutlined,
  AuditOutlined,
  MessageOutlined
} from '@ant-design/icons-vue'
import { useAuthStore } from '../stores/auth.js'
import { useMessageStore } from '../stores/messages.js'
import { useUserStore } from '../stores/users.js'
import logo from '../assets/logo.png'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const messageStore = useMessageStore()
const userStore = useUserStore()

const collapsed = ref(false)

const roleLabelMap = {
  student: '学生',
  teacher: '教师',
  admin: '管理员',
  superadmin: '超级管理员'
}
const roleColorMap = {
  student: 'blue',
  teacher: 'green',
  admin: 'orange',
  superadmin: 'red'
}

const roleLabel = computed(() => roleLabelMap[auth.role] || '')
const roleTagColor = computed(() => roleColorMap[auth.role] || 'default')
const displayName = computed(() => auth.currentUser?.name || auth.currentUser?.username || '')

const unreadCount = computed(() => {
  if (!auth.currentUser) return 0
  return messageStore.unreadCount(auth.currentUser.id, auth.role)
})

const pendingApproveCount = computed(() => userStore.pendingUsers.length)

const menuConfig = {
  student: [
    { key: 'my-grades', label: '我的成绩', icon: BookOutlined },
    { key: 'messages', label: '消息中心', icon: MessageOutlined }
  ],
  teacher: [
    { key: 'teaching', label: '教学管理', icon: TeamOutlined },
    { key: 'messages', label: '消息中心', icon: MessageOutlined }
  ],
  admin: [
    { key: 'students', label: '学生管理', icon: SolutionOutlined },
    { key: 'accounts', label: '账号管理', icon: KeyOutlined },
    { key: 'classes', label: '班级管理', icon: ApartmentOutlined },
    { key: 'teachers', label: '教师管理', icon: TeamOutlined },
    { key: 'subjects', label: '学科管理', icon: BookOutlined },
    { key: 'approve', label: '注册审核', icon: AuditOutlined },
    { key: 'messages', label: '消息中心', icon: MessageOutlined }
  ],
  superadmin: [
    { key: 'students', label: '学生管理', icon: SolutionOutlined },
    { key: 'accounts', label: '账号管理', icon: KeyOutlined },
    { key: 'classes', label: '班级管理', icon: ApartmentOutlined },
    { key: 'teachers', label: '教师管理', icon: TeamOutlined },
    { key: 'subjects', label: '学科管理', icon: BookOutlined },
    { key: 'approve', label: '注册审核', icon: AuditOutlined },
    { key: 'admins', label: '管理员管理', icon: CrownOutlined },
    { key: 'messages', label: '消息中心', icon: MessageOutlined }
  ]
}

const menuItems = computed(() => {
  const base = menuConfig[auth.role] || []
  return [...base, { key: 'profile', label: '个人信息', icon: ProfileOutlined }]
})

const activeKey = computed(() => route.name)

const handleNavClick = ({ key }) => {
  router.push({ name: key })
}

const handleMenuClick = ({ key }) => {
  if (key === 'logout') {
    auth.logout()
    router.replace('/login')
  } else if (key === 'profile') {
    router.push({ name: 'profile' })
  }
}
</script>
