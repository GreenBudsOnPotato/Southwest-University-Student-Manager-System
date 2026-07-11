import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { loadFromStorage, saveToStorage, removeFromStorage } from '../utils/storage.js'
import { useUserStore } from './users.js'

// localStorage存储键名
const SESSION_KEY = 'student-manager:session'      // 存储当前登录用户ID
const LOGIN_TIME_KEY = 'student-manager:login-time' // 存储登录时间戳

/**
 * 认证状态管理Store
 * 负责用户登录、登出、认证状态管理及会话超时判断
 */
export const useAuthStore = defineStore('auth', () => {
  const userStore = useUserStore()
  
  // 当前登录用户ID，从localStorage加载实现持久化
  const currentUserId = ref(loadFromStorage(SESSION_KEY, null))
  // 登录时间戳，用于判断会话是否超时
  const loginTime = ref(loadFromStorage(LOGIN_TIME_KEY, null))

  // 监听用户ID变化，自动同步到localStorage
  watch(currentUserId, (val) => {
    if (val) saveToStorage(SESSION_KEY, val)
    else removeFromStorage(SESSION_KEY)
  })

  // 监听登录时间变化，自动同步到localStorage
  watch(loginTime, (val) => {
    if (val) saveToStorage(LOGIN_TIME_KEY, val)
    else removeFromStorage(LOGIN_TIME_KEY)
  })

  /** 当前登录用户对象（从用户Store获取完整信息） */
  const currentUser = computed(() => {
    if (!currentUserId.value) return null
    return userStore.getById(currentUserId.value)
  })

  /** 用户是否已认证 */
  const isAuthenticated = computed(() => !!currentUser.value)
  /** 当前用户角色 */
  const role = computed(() => currentUser.value?.role || null)

  /**
   * 用户登录
   * @param {string} identifier - 登录标识（用户名/学号/工号/姓名/邮箱）
   * @param {string} password - 密码
   * @returns {object} - { ok: boolean, message?: string, role?: string }
   */
  function login(identifier, password) {
    // 通过多种标识查找用户
    const user = userStore.findByLoginIdentifier(identifier)
    if (!user || user.password !== password) {
      return { ok: false, message: '账号或密码错误' }
    }
    // 非管理员账号需审核通过才能登录
    if (user.role !== 'superadmin' && user.role !== 'admin' && user.approved === false) {
      return { ok: false, message: '您的账号尚未通过审核，请等待管理员审核' }
    }
    // 记录用户ID和登录时间
    currentUserId.value = user.id
    loginTime.value = Date.now()
    return { ok: true, role: user.role }
  }

  /** 用户登出，清除登录状态和时间戳 */
  function logout() {
    currentUserId.value = null
    loginTime.value = null
  }

  /**
   * 判断会话是否超时
   * @param {number} maxHours - 最大登录时长（小时），默认24小时
   * @returns {boolean} - 是否超时
   */
  function isSessionExpired(maxHours = 24) {
    if (!loginTime.value) return false
    const maxMs = maxHours * 60 * 60 * 1000
    return Date.now() - loginTime.value > maxMs
  }

  /**
   * 根据角色返回默认首页路由
   * @param {string} r - 用户角色
   * @returns {string} - 路由路径
   */
  function homeRouteForRole(r) {
    switch (r) {
      case 'student':
        return '/my-grades'
      case 'teacher':
        return '/teaching'
      case 'admin':
      case 'superadmin':
        return '/students'
      default:
        return '/login'
    }
  }

  return { currentUserId, currentUser, isAuthenticated, role, loginTime, login, logout, isSessionExpired, homeRouteForRole }
})