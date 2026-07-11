import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// 默认学科列表
const DEFAULT_SUBJECTS = [
  { key: 'highMath', label: '高等数学IIB', published: true },
  { key: 'cpp', label: '面向对象高级程序设计语言（C++）', published: true },
  { key: 'dataStructure', label: '数据结构', published: true },
  { key: 'computerOrg', label: '计算机组成原理', published: true },
  { key: 'discreteMath', label: '离散数学', published: true }
]

/**
 * 学科管理Store
 * 负责学科的增删改查、发布状态管理及持久化存储
 */
export const useSubjectStore = defineStore('subjects', () => {
  // 学科列表，从localStorage加载，若无数据则使用默认学科
  const subjects = ref(JSON.parse(localStorage.getItem('subjects')) || [...DEFAULT_SUBJECTS])

  /** 已发布学科列表 */
  const publishedSubjects = computed(() => subjects.value.filter((s) => s.published))
  /** 未发布学科列表 */
  const unpublishedSubjects = computed(() => subjects.value.filter((s) => !s.published))
  /** 所有学科key列表 */
  const subjectKeys = computed(() => subjects.value.map((s) => s.key))
  /** 已发布学科key列表 */
  const publishedKeys = computed(() => publishedSubjects.value.map((s) => s.key))

  /** 将学科列表保存到localStorage */
  function save() {
    localStorage.setItem('subjects', JSON.stringify(subjects.value))
  }

  /**
   * 添加新学科（默认未发布状态）
   * @param {string} label - 学科名称
   * @returns {object} - { ok: boolean, message?: string }
   */
  function add(label) {
    const key = label.toLowerCase().replace(/[\s\（\）\(\)\-\+]/g, '')
    if (subjects.value.some((s) => s.key === key)) {
      return { ok: false, message: '该学科已存在' }
    }
    subjects.value.push({
      key,
      label,
      published: false
    })
    save()
    return { ok: true, message: '添加成功' }
  }

  /**
   * 更新学科信息
   * @param {string} key - 学科key
   * @param {object} data - 更新数据
   * @returns {object} - { ok: boolean, message?: string }
   */
  function update(key, data) {
    const index = subjects.value.findIndex((s) => s.key === key)
    if (index === -1) return { ok: false, message: '学科不存在' }
    subjects.value[index] = { ...subjects.value[index], ...data }
    save()
    return { ok: true, message: '更新成功' }
  }

  /**
   * 删除学科
   * @param {string} key - 学科key
   * @returns {object} - { ok: boolean, message?: string }
   */
  function remove(key) {
    const index = subjects.value.findIndex((s) => s.key === key)
    if (index === -1) return { ok: false, message: '学科不存在' }
    subjects.value.splice(index, 1)
    save()
    return { ok: true, message: '删除成功' }
  }

  /**
   * 切换学科发布状态
   * @param {string} key - 学科key
   * @returns {object} - { ok: boolean, message?: string }
   */
  function togglePublish(key) {
    const subject = subjects.value.find((s) => s.key === key)
    if (!subject) return { ok: false, message: '学科不存在' }
    subject.published = !subject.published
    save()
    return { ok: true, message: subject.published ? '已发布' : '已取消发布' }
  }

  /**
   * 根据key查找学科
   * @param {string} key - 学科key
   * @returns {object|undefined} - 学科对象
   */
  function getByKey(key) {
    return subjects.value.find((s) => s.key === key)
  }

  /**
   * 获取学科名称
   * @param {string} key - 学科key
   * @returns {string} - 学科名称，若未找到则返回key
   */
  function getSubjectLabel(key) {
    const subject = getByKey(key)
    return subject ? subject.label : key
  }

  /** 重置为默认学科列表 */
  function resetToDefault() {
    subjects.value = [...DEFAULT_SUBJECTS]
    save()
  }

  return {
    subjects,
    publishedSubjects,
    unpublishedSubjects,
    subjectKeys,
    publishedKeys,
    add,
    update,
    remove,
    togglePublish,
    getByKey,
    getSubjectLabel,
    resetToDefault
  }
})