import { defineStore } from 'pinia'
import { ref, watch, computed } from 'vue'
import { loadFromStorage, saveToStorage } from '../utils/storage.js'

// localStorage存储键名
const STORAGE_KEY = 'student-manager:messages'

/** 生成消息唯一ID */
function genId() {
  return 'msg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
}

/**
 * 消息管理Store
 * 负责消息的发送、接收、阅读状态管理及持久化存储
 * 支持向个人、角色或所有用户发送消息
 */
export const useMessageStore = defineStore('messages', () => {
  // 消息列表，从localStorage加载实现持久化
  const messages = ref(loadFromStorage(STORAGE_KEY) || [])

  // 监听消息变化，自动同步到localStorage
  watch(messages, (val) => saveToStorage(STORAGE_KEY, val), { deep: true })

  /**
   * 发送消息
   * @param {object} data - 消息数据
   * @param {string} data.senderId - 发送者ID
   * @param {string} data.senderName - 发送者姓名
   * @param {string} data.senderRole - 发送者角色
   * @param {array} data.recipientIds - 接收者ID列表（支持'all'表示全体，'role:xxx'表示角色）
   * @param {string} data.title - 消息标题
   * @param {string} data.content - 消息内容
   * @param {string} data.type - 消息类型（info/warning/error/success）
   * @returns {object} - 创建的消息对象
   */
  function sendMessage(data) {
    const msg = {
      id: genId(),
      senderId: data.senderId,
      senderName: data.senderName,
      senderRole: data.senderRole,
      recipientIds: data.recipientIds || [],
      title: data.title,
      content: data.content,
      type: data.type || 'info',
      createdAt: Date.now(),
      readBy: []
    }
    messages.value.unshift(msg)
    return msg
  }

  /**
   * 向所有用户发送消息
   * @param {object} data - 消息数据（同sendMessage）
   * @returns {object} - 创建的消息对象
   */
  function sendToAll(data) {
    return sendMessage({
      ...data,
      recipientIds: ['all']
    })
  }

  /**
   * 向指定角色的所有用户发送消息
   * @param {string} role - 目标角色
   * @param {object} data - 消息数据（同sendMessage）
   * @returns {object} - 创建的消息对象
   */
  function sendToRole(role, data) {
    return sendMessage({
      ...data,
      recipientIds: [`role:${role}`]
    })
  }

  /**
   * 标记消息为已读
   * @param {string} messageId - 消息ID
   * @param {string} userId - 用户ID
   */
  function markAsRead(messageId, userId) {
    const msg = messages.value.find((m) => m.id === messageId)
    if (msg && !msg.readBy.includes(userId)) {
      msg.readBy.push(userId)
    }
  }

  /**
   * 标记所有消息为已读
   * @param {string} userId - 用户ID
   */
  function markAllAsRead(userId) {
    messages.value.forEach((msg) => {
      if (!msg.readBy.includes(userId)) {
        msg.readBy.push(userId)
      }
    })
  }

  /**
   * 获取当前用户的消息列表
   * @param {string} userId - 用户ID
   * @param {string} userRole - 用户角色
   * @returns {array} - 该用户可见的消息列表
   */
  const myMessages = computed(() => (userId, userRole) => {
    return messages.value.filter((msg) => {
      if (msg.recipientIds.includes('all')) return true
      if (msg.recipientIds.includes(`role:${userRole}`)) return true
      if (msg.recipientIds.includes(userId)) return true
      return false
    })
  })

  /**
   * 获取当前用户的未读消息数量
   * @param {string} userId - 用户ID
   * @param {string} userRole - 用户角色
   * @returns {number} - 未读消息数量
   */
  const unreadCount = computed(() => (userId, userRole) => {
    return myMessages.value(userId, userRole).filter((m) => !m.readBy.includes(userId)).length
  })

  /**
   * 删除消息
   * @param {string} messageId - 消息ID
   */
  function remove(messageId) {
    const index = messages.value.findIndex((m) => m.id === messageId)
    if (index !== -1) {
      messages.value.splice(index, 1)
    }
  }

  return {
    messages,
    sendMessage,
    sendToAll,
    sendToRole,
    markAsRead,
    markAllAsRead,
    myMessages,
    unreadCount,
    remove
  }
})