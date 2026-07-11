import { useAuthStore } from '../stores/auth.js'
import { useConfigStore } from '../stores/config.js'
import { router } from '../router/index.js'
import { message } from 'ant-design-vue'

// 防止重复触发超时处理
let isProcessing = false

/**
 * 检查登录状态和会话超时
 * 在所有数据操作（保存、删除、修改）前调用此函数
 * @returns {boolean} - 是否通过认证（未超时）
 */
export const checkAuthTimeout = () => {
  if (isProcessing) return false
  const auth = useAuthStore()
  const config = useConfigStore()
  
  // 检查是否已认证
  if (!auth.isAuthenticated) {
    isProcessing = true
    message.error('请先登录')
    router.replace('/login')
    setTimeout(() => { isProcessing = false }, 1000)
    return false
  }
  
  // 检查登录会话是否超时（根据系统配置的最大登录时长）
  if (config.maxLoginDurationEnabled && auth.isSessionExpired(config.maxLoginDurationSeconds / 3600)) {
    isProcessing = true
    message.error('登录超时，请重新登录')
    auth.logout()
    router.replace('/login')
    setTimeout(() => { isProcessing = false }, 1000)
    return false
  }
  
  return true
}

/**
 * 高阶函数：包装回调函数，自动进行登录超时检查
 * @param {function} callback - 原始回调函数
 * @returns {function} - 包装后的函数
 */
export const requireAuth = (callback) => {
  return (...args) => {
    if (checkAuthTimeout()) {
      return callback(...args)
    }
  }
}