import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { generateMockClasses, classKey } from '../utils/mockData.js'
import { loadFromStorage, saveToStorage } from '../utils/storage.js'
import { useStudentStore } from './students.js'

// localStorage存储键名
const STORAGE_KEY = 'student-manager:classes'

/**
 * 班级管理Store
 * 负责班级数据的增删改查及学生关联统计
 */
export const useClassStore = defineStore('classes', () => {
  const studentStore = useStudentStore()
  
  // 班级列表，从localStorage加载，若无数据则生成模拟数据
  const classes = ref(loadFromStorage(STORAGE_KEY) ?? generateMockClasses(studentStore.students))

  // 监听班级列表变化，自动同步到localStorage
  watch(classes, (val) => saveToStorage(STORAGE_KEY, val), { deep: true })

  /**
   * 添加班级
   * @param {object} data - 班级数据
   * @param {string} data.grade - 年级
   * @param {string} data.className - 班级名称
   * @returns {object} - { ok: boolean, message?: string }
   */
  function add(data) {
    const id = classKey(data.grade, data.className)
    if (classes.value.some((c) => c.id === id)) {
      return { ok: false, message: '该年级+班级组合已存在' }
    }
    classes.value.push({ ...data, id })
    return { ok: true }
  }

  /**
   * 更新班级信息
   * @param {string} id - 班级ID
   * @param {object} data - 更新数据
   */
  function update(id, data) {
    const index = classes.value.findIndex((c) => c.id === id)
    if (index !== -1) {
      classes.value[index] = { ...classes.value[index], ...data, id }
    }
  }

  /**
   * 删除班级
   * @param {string} id - 班级ID
   */
  function remove(id) {
    const index = classes.value.findIndex((c) => c.id === id)
    if (index !== -1) classes.value.splice(index, 1)
  }

  /**
   * 获取班级学生数量
   * @param {string} id - 班级ID
   * @returns {number} - 学生数量
   */
  function studentCount(id) {
    const cls = classes.value.find((c) => c.id === id)
    if (!cls) return 0
    return studentStore.students.filter((s) => classKey(s.grade, s.class) === id).length
  }

  return { classes, add, update, remove, studentCount }
})