import { defineStore } from 'pinia'
import { ref, watch, computed } from 'vue'
import { generateMockUsers } from '../utils/mockData.js'
import { loadFromStorage, saveToStorage } from '../utils/storage.js'
import { useStudentStore } from './students.js'

// localStorage存储键名
const STORAGE_KEY = 'student-manager:users'

/** 生成用户唯一ID */
function genId() {
  return 'u-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
}

/**
 * 用户账号管理Store
 * 负责用户的注册、创建、审核、更新及删除操作
 * 支持多标识登录（用户名/学号/工号/姓名/邮箱）
 */
export const useUserStore = defineStore('users', () => {
  const studentStore = useStudentStore()
  
  // 用户列表，从localStorage加载，若无数据则生成模拟数据
  const users = ref(loadFromStorage(STORAGE_KEY) ?? generateMockUsers(studentStore.students))

  // 监听用户列表变化，自动同步到localStorage
  watch(users, (val) => saveToStorage(STORAGE_KEY, val), { deep: true })

  /**
   * 根据用户名查找用户
   * @param {string} username - 用户名
   * @returns {object|null} - 用户对象或null
   */
  function findByUsername(username) {
    return users.value.find((u) => u.username === username) || null
  }

  /**
   * 根据登录标识查找用户（支持多种标识）
   * @param {string} identifier - 登录标识（用户名/学号/工号/姓名/邮箱）
   * @returns {object|null} - 用户对象或null
   */
  function findByLoginIdentifier(identifier) {
    return users.value.find((u) => 
      u.username === identifier ||
      u.studentId === identifier ||
      u.teacherId === identifier ||
      u.name === identifier ||
      u.email === identifier
    ) || null
  }

  /**
   * 根据ID查找用户
   * @param {string} id - 用户ID
   * @returns {object|null} - 用户对象或null
   */
  function getById(id) {
    return users.value.find((u) => u.id === id) || null
  }

  /**
   * 注册普通账号（学生或教师）
   * @param {object} params - 注册参数
   * @param {string} params.username - 用户名
   * @param {string} params.password - 密码
   * @param {string} params.email - 邮箱
   * @param {string} params.role - 角色（student/teacher）
   * @param {string} params.name - 姓名
   * @param {string} params.studentId - 学号（学生）
   * @param {string} params.teacherId - 工号（教师）
   * @returns {object} - { ok: boolean, message?: string }
   */
  function register({ username, password, email, role, name, studentId, teacherId }) {
    if (!username || !password) {
      return { ok: false, message: '用户名和密码不能为空' }
    }
    if (findByUsername(username)) {
      return { ok: false, message: '用户名已存在' }
    }
    if (role === 'student') {
      if (!studentId) {
        return { ok: false, message: '请选择要绑定的学号' }
      }
      if (users.value.some((u) => u.role === 'student' && u.studentId === studentId)) {
        return { ok: false, message: '该学号已被其他账号绑定' }
      }
      const student = studentStore.getById(studentId)
      if (!student) {
        return { ok: false, message: '未找到该学号对应的学生记录' }
      }
      const studentEmail = email || `${username}@email.swu.edu.cn`
      users.value.push({
        id: genId(),
        username,
        password,
        email: studentEmail,
        role: 'student',
        studentId,
        approved: false
      })
      return { ok: true }
    }

    if (role === 'teacher') {
      if (!name) {
        return { ok: false, message: '请填写姓名' }
      }
      if (!teacherId) {
        return { ok: false, message: '请填写工号' }
      }
      const teacherEmail = email || `${username}@swu.edu.cn`
      users.value.push({
        id: genId(),
        username,
        password,
        email: teacherEmail,
        role: 'teacher',
        name,
        teacherId,
        boundClasses: [],
        boundSubjects: [],
        approved: false
      })
      return { ok: true }
    }

    return { ok: false, message: '不支持的注册角色' }
  }

  /**
   * 管理员创建账号（教师/管理员/超级管理员，学生账号需通过注册绑定学号）
   * @param {object} data - 账号数据
   * @returns {object} - { ok: boolean, message?: string }
   */
  function createAccount(data) {
    if (!data.username) {
      return { ok: false, message: '用户名不能为空' }
    }
    if (findByUsername(data.username)) {
      return { ok: false, message: '用户名已存在' }
    }
    let password = data.password
    // 密码留空时使用默认规则：学生用学号，教师用工号，其他用'123456'
    if (!password) {
      if (data.role === 'student' && data.studentId) {
        password = data.studentId
      } else if (data.role === 'teacher' && data.teacherId) {
        password = data.teacherId
      } else {
        password = '123456'
      }
    }
    let email = data.email
    if (!email) {
      if (data.role === 'student') {
        email = `${data.username}@email.swu.edu.cn`
      } else if (data.role === 'teacher') {
        email = `${data.username}@swu.edu.cn`
      } else {
        email = ''
      }
    }
    const base = {
      id: genId(),
      username: data.username,
      password: password,
      email: email,
      role: data.role,
      name: data.name || '',
      approved: true
    }
    if (data.role === 'teacher') {
      base.teacherId = data.teacherId
      base.boundClasses = data.boundClasses || []
      base.boundSubjects = data.boundSubjects || []
    }
    if (data.role === 'student') {
      base.studentId = data.studentId
    }
    users.value.push(base)
    return { ok: true }
  }

  /**
   * 审核通过用户注册申请
   * @param {string} id - 用户ID
   */
  function approve(id) {
    const user = getById(id)
    if (user) {
      user.approved = true
    }
  }

  /**
   * 拒绝用户注册申请（删除用户）
   * @param {string} id - 用户ID
   */
  function reject(id) {
    const index = users.value.findIndex((u) => u.id === id)
    if (index !== -1) {
      users.value.splice(index, 1)
    }
  }

  /** 待审核用户列表 */
  const pendingUsers = computed(() => users.value.filter((u) => !u.approved))

  /**
   * 更新用户信息
   * @param {string} id - 用户ID
   * @param {object} data - 更新数据
   */
  function update(id, data) {
    const index = users.value.findIndex((u) => u.id === id)
    if (index !== -1) {
      users.value[index] = { ...users.value[index], ...data, id }
    }
  }

  /**
   * 删除用户
   * @param {string} id - 用户ID
   */
  function remove(id) {
    const index = users.value.findIndex((u) => u.id === id)
    if (index !== -1) users.value.splice(index, 1)
  }

  /**
   * 检查用户名是否已被占用（排除指定ID）
   * @param {string} username - 用户名
   * @param {string|null} excludeId - 排除的用户ID
   * @returns {boolean} - 是否已被占用
   */
  function isUsernameTaken(username, excludeId = null) {
    return users.value.some((u) => u.username === username && u.id !== excludeId)
  }

  return {
    users,
    findByUsername,
    findByLoginIdentifier,
    getById,
    register,
    createAccount,
    update,
    remove,
    isUsernameTaken,
    approve,
    reject,
    pendingUsers
  }
})