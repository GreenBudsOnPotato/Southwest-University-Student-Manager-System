import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

/**
 * 系统配置管理Store
 * 负责管理系统超时设置、密码规则等全局配置，并持久化到localStorage
 */
export const useConfigStore = defineStore('config', () => {
  // 空闲超时设置
  const idleTimeoutEnabled = ref(true)          // 是否启用空闲超时
  const idleTimeoutSeconds = ref(900)           // 空闲超时时间（秒），默认15分钟

  // 最大登录时长设置
  const maxLoginDurationEnabled = ref(true)     // 是否启用最大登录时长限制
  const maxLoginDurationSeconds = ref(86400)     // 最大登录时长（秒），默认24小时

  // 密码规则设置
  const passwordMinLength = ref(6)              // 密码最小长度
  const passwordMaxLength = ref(32)             // 密码最大长度
  const passwordRequireUpper = ref(false)       // 是否要求大写字母
  const passwordRequireLower = ref(false)       // 是否要求小写字母
  const passwordRequireDigit = ref(false)       // 是否要求数字
  const passwordRequireSpecial = ref(false)     // 是否要求特殊字符

  /** 从localStorage加载保存的配置 */
  const loadConfig = () => {
    const saved = localStorage.getItem('app_config')
    if (saved) {
      try {
        const data = JSON.parse(saved)
        idleTimeoutEnabled.value = data.idleTimeoutEnabled ?? true
        idleTimeoutSeconds.value = data.idleTimeoutSeconds ?? 900
        maxLoginDurationEnabled.value = data.maxLoginDurationEnabled ?? true
        maxLoginDurationSeconds.value = data.maxLoginDurationSeconds ?? 86400
        passwordMinLength.value = data.passwordMinLength ?? 6
        passwordMaxLength.value = data.passwordMaxLength ?? 32
        passwordRequireUpper.value = data.passwordRequireUpper ?? false
        passwordRequireLower.value = data.passwordRequireLower ?? false
        passwordRequireDigit.value = data.passwordRequireDigit ?? false
        passwordRequireSpecial.value = data.passwordRequireSpecial ?? false
      } catch (e) {
        console.error('Failed to load config:', e)
      }
    }
  }

  /** 将当前配置保存到localStorage */
  const saveConfig = () => {
    localStorage.setItem('app_config', JSON.stringify({
      idleTimeoutEnabled: idleTimeoutEnabled.value,
      idleTimeoutSeconds: idleTimeoutSeconds.value,
      maxLoginDurationEnabled: maxLoginDurationEnabled.value,
      maxLoginDurationSeconds: maxLoginDurationSeconds.value,
      passwordMinLength: passwordMinLength.value,
      passwordMaxLength: passwordMaxLength.value,
      passwordRequireUpper: passwordRequireUpper.value,
      passwordRequireLower: passwordRequireLower.value,
      passwordRequireDigit: passwordRequireDigit.value,
      passwordRequireSpecial: passwordRequireSpecial.value
    }))
  }

  /**
   * 更新系统配置
   * @param {object} newConfig - 新配置对象
   */
  const updateConfig = (newConfig) => {
    if (newConfig.idleTimeoutEnabled !== undefined) {
      idleTimeoutEnabled.value = newConfig.idleTimeoutEnabled
    }
    if (newConfig.idleTimeoutSeconds !== undefined) {
      idleTimeoutSeconds.value = Math.max(0, parseInt(newConfig.idleTimeoutSeconds) || 900)
    }
    if (newConfig.maxLoginDurationEnabled !== undefined) {
      maxLoginDurationEnabled.value = newConfig.maxLoginDurationEnabled
    }
    if (newConfig.maxLoginDurationSeconds !== undefined) {
      maxLoginDurationSeconds.value = Math.max(0, parseInt(newConfig.maxLoginDurationSeconds) || 86400)
    }
    if (newConfig.passwordMinLength !== undefined) {
      passwordMinLength.value = Math.max(1, parseInt(newConfig.passwordMinLength) || 6)
    }
    if (newConfig.passwordMaxLength !== undefined) {
      passwordMaxLength.value = Math.max(passwordMinLength.value, parseInt(newConfig.passwordMaxLength) || 32)
    }
    if (newConfig.passwordRequireUpper !== undefined) {
      passwordRequireUpper.value = newConfig.passwordRequireUpper
    }
    if (newConfig.passwordRequireLower !== undefined) {
      passwordRequireLower.value = newConfig.passwordRequireLower
    }
    if (newConfig.passwordRequireDigit !== undefined) {
      passwordRequireDigit.value = newConfig.passwordRequireDigit
    }
    if (newConfig.passwordRequireSpecial !== undefined) {
      passwordRequireSpecial.value = newConfig.passwordRequireSpecial
    }
    saveConfig()
  }

  /**
   * 验证密码是否符合当前规则
   * @param {string} password - 待验证密码
   * @returns {object} - { valid: boolean, message: string }
   */
  const validatePassword = (password) => {
    if (!password) return { valid: false, message: '请输入密码' }
    if (password.length < passwordMinLength.value) {
      return { valid: false, message: `密码长度不能少于${passwordMinLength.value}位` }
    }
    if (password.length > passwordMaxLength.value) {
      return { valid: false, message: `密码长度不能超过${passwordMaxLength.value}位` }
    }
    if (passwordRequireUpper.value && !/[A-Z]/.test(password)) {
      return { valid: false, message: '密码必须包含大写字母' }
    }
    if (passwordRequireLower.value && !/[a-z]/.test(password)) {
      return { valid: false, message: '密码必须包含小写字母' }
    }
    if (passwordRequireDigit.value && !/\d/.test(password)) {
      return { valid: false, message: '密码必须包含数字' }
    }
    if (passwordRequireSpecial.value && !/[^a-zA-Z0-9]/.test(password)) {
      return { valid: false, message: '密码必须包含特殊字符' }
    }
    return { valid: true, message: '' }
  }

  /**
   * 获取密码验证规则数组（用于表单验证）
   * @returns {array} - 验证规则数组
   */
  const getPasswordRules = () => {
    const rules = []
    const min = passwordMinLength.value
    const max = passwordMaxLength.value
    rules.push({
      validator: (_, value) => {
        if (!value) return Promise.resolve()
        if (value.length < min) {
          return Promise.reject(`密码长度不能少于${min}位`)
        }
        if (value.length > max) {
          return Promise.reject(`密码长度不能超过${max}位`)
        }
        return Promise.resolve()
      }
    })
    if (passwordRequireUpper.value) {
      rules.push({
        validator: (_, value) => {
          if (!value) return Promise.resolve()
          if (!/[A-Z]/.test(value)) {
            return Promise.reject('密码必须包含大写字母')
          }
          return Promise.resolve()
        }
      })
    }
    if (passwordRequireLower.value) {
      rules.push({
        validator: (_, value) => {
          if (!value) return Promise.resolve()
          if (!/[a-z]/.test(value)) {
            return Promise.reject('密码必须包含小写字母')
          }
          return Promise.resolve()
        }
      })
    }
    if (passwordRequireDigit.value) {
      rules.push({
        validator: (_, value) => {
          if (!value) return Promise.resolve()
          if (!/\d/.test(value)) {
            return Promise.reject('密码必须包含数字')
          }
          return Promise.resolve()
        }
      })
    }
    if (passwordRequireSpecial.value) {
      rules.push({
        validator: (_, value) => {
          if (!value) return Promise.resolve()
          if (!/[^a-zA-Z0-9]/.test(value)) {
            return Promise.reject('密码必须包含特殊字符')
          }
          return Promise.resolve()
        }
      })
    }
    return rules
  }

  // 监听所有配置变化，自动保存到localStorage
  watch([
    idleTimeoutEnabled, idleTimeoutSeconds,
    maxLoginDurationEnabled, maxLoginDurationSeconds,
    passwordMinLength, passwordMaxLength,
    passwordRequireUpper, passwordRequireLower,
    passwordRequireDigit, passwordRequireSpecial
  ], () => {
    saveConfig()
  })

  return {
    idleTimeoutEnabled,
    idleTimeoutSeconds,
    maxLoginDurationEnabled,
    maxLoginDurationSeconds,
    passwordMinLength,
    passwordMaxLength,
    passwordRequireUpper,
    passwordRequireLower,
    passwordRequireDigit,
    passwordRequireSpecial,
    loadConfig,
    saveConfig,
    updateConfig,
    validatePassword,
    getPasswordRules
  }
})