import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { generateMockStudents } from '../utils/mockData.js'
import { loadFromStorage, saveToStorage, removeFromStorage } from '../utils/storage.js'

// localStorage存储键名
const STORAGE_KEY = 'student-manager:students'

/**
 * 学生信息管理Store
 * 负责学生数据的CRUD操作、成绩计算及学科同步
 */
export const useStudentStore = defineStore('students', () => {
  // 学生列表，从localStorage加载，若无数据则生成模拟数据
  const students = ref(loadFromStorage(STORAGE_KEY) ?? generateMockStudents(46))

  // 监听学生列表变化，自动同步到localStorage
  watch(students, (val) => saveToStorage(STORAGE_KEY, val), { deep: true })

  /**
   * 根据ID查找学生
   * @param {string} id - 学生ID
   * @returns {object|null} - 学生对象或null
   */
  function getById(id) {
    return students.value.find((s) => s.id === id) || null
  }

  /**
   * 添加学生
   * @param {object} data - 学生数据
   */
  function add(data) {
    students.value.push(data)
  }

  /**
   * 更新学生信息
   * @param {string} id - 学生ID
   * @param {object} data - 更新数据
   */
  function update(id, data) {
    const index = students.value.findIndex((s) => s.id === id)
    if (index !== -1) {
      students.value[index] = { ...students.value[index], ...data, id }
    }
  }

  /**
   * 更新学生成绩（自动重新计算总分）
   * @param {string} id - 学生ID
   * @param {object} scores - 成绩数据对象
   */
  function updateScores(id, scores) {
    const index = students.value.findIndex((s) => s.id === id)
    if (index === -1) return
    const record = { ...students.value[index], ...scores }
    record.total = calculateTotal(record)
    students.value[index] = record
  }

  /**
   * 计算学生总分（仅包含已发布学科）
   * @param {object} record - 学生记录
   * @returns {number} - 总分
   */
  function calculateTotal(record) {
    try {
      const { useSubjectStore } = require('./subjects.js')
      const subjectStore = useSubjectStore()
      return subjectStore.publishedKeys.reduce((sum, key) => {
        const val = record[key]
        if (val === null || val === undefined || val === '') return sum
        return sum + (Number(val) || 0)
      }, 0)
    } catch {
      const defaultKeys = ['highMath', 'cpp', 'dataStructure', 'computerOrg', 'discreteMath']
      return defaultKeys.reduce((sum, key) => sum + (Number(record[key]) || 0), 0)
    }
  }

  /**
   * 同步新学科到所有学生记录
   * @param {string} subjectKey - 新学科的key
   */
  function syncNewSubject(subjectKey) {
    students.value.forEach((student) => {
      if (student[subjectKey] === undefined) {
        student[subjectKey] = null
      }
    })
  }

  /**
   * 删除学生
   * @param {string} id - 学生ID
   */
  function remove(id) {
    const index = students.value.findIndex((s) => s.id === id)
    if (index !== -1) students.value.splice(index, 1)
  }

  /** 重置为演示数据 */
  function resetToDemo() {
    removeFromStorage(STORAGE_KEY)
    students.value = generateMockStudents(46)
  }

  return { students, getById, add, update, updateScores, calculateTotal, syncNewSubject, remove, resetToDemo }
})