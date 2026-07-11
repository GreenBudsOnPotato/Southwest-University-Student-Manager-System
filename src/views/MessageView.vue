<template>
  <a-card :title="'消息中心'">
    <template #extra>
      <a-space>
        <a-button @click="markAllAsRead" v-if="unreadCount > 0">
          <template #icon><check-square-outlined /></template>
          全部已读
        </a-button>
        <a-button type="primary" @click="showSendModal = true" v-if="isAdmin">
          <template #icon><mail-outlined /></template>
          发送消息
        </a-button>
      </a-space>
    </template>

    <a-empty v-if="!myMessages.length" description="暂无消息" />

    <a-timeline v-else mode="left">
      <a-timeline-item
        v-for="msg in myMessages"
        :key="msg.id"
        :color="typeColorMap[msg.type]"
        :dot="msg.readBy.includes(auth.currentUser.id) ? undefined : { color: '#1890ff', type: 'dot' }"
      >
        <a-card hoverable :class="{ 'is-read': msg.readBy.includes(auth.currentUser.id) }" @click="markAsRead(msg.id)">
          <a-row :gutter="16">
            <a-col :span="18">
              <a-typography-title :level="5" :style="{ marginBottom: 4 }">{{ msg.title }}</a-typography-title>
              <a-typography-text type="secondary" :style="{ marginBottom: 4 }">
                来自：{{ msg.senderName }}（{{ roleLabelMap[msg.senderRole] }}）
              </a-typography-text>
              <a-typography-paragraph :style="{ marginBottom: 0 }">{{ msg.content }}</a-typography-paragraph>
            </a-col>
            <a-col :span="6" style="text-align: right">
              <a-typography-text type="secondary">{{ formatTime(msg.createdAt) }}</a-typography-text>
              <a-tag v-if="!msg.readBy.includes(auth.currentUser.id)" color="blue">未读</a-tag>
            </a-col>
          </a-row>
        </a-card>
      </a-timeline-item>
    </a-timeline>

    <a-modal title="发送系统消息" :open="showSendModal" ok-text="发送" cancel-text="取消" @ok="handleSend" @cancel="showSendModal = false">
      <a-form ref="sendFormRef" :model="sendForm" :rules="sendRules" layout="vertical">
        <a-form-item label="发送范围" name="scope">
          <a-radio-group v-model:value="sendForm.scope">
            <a-radio value="all">全体用户</a-radio>
            <a-radio value="student">学生</a-radio>
            <a-radio value="teacher">教师</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="消息类型" name="type">
          <a-select v-model:value="sendForm.type">
            <a-select-option value="info">通知</a-select-option>
            <a-select-option value="success">成功</a-select-option>
            <a-select-option value="warning">警告</a-select-option>
            <a-select-option value="error">错误</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="消息标题" name="title">
          <a-input v-model:value="sendForm.title" placeholder="请输入消息标题" />
        </a-form-item>
        <a-form-item label="消息内容" name="content">
          <a-textarea v-model:value="sendForm.content" rows="4" placeholder="请输入消息内容" />
        </a-form-item>
      </a-form>
    </a-modal>
  </a-card>
</template>

<script setup>
import { ref, computed } from 'vue'
import { message } from 'ant-design-vue'
import { CheckSquareOutlined, MailOutlined } from '@ant-design/icons-vue'
import { useAuthStore } from '../stores/auth.js'
import { useMessageStore } from '../stores/messages.js'
import { checkAuthTimeout } from '../utils/authCheck.js'

const auth = useAuthStore()
const messageStore = useMessageStore()

const isAdmin = computed(() => ['admin', 'superadmin'].includes(auth.role))

const roleLabelMap = {
  student: '学生',
  teacher: '教师',
  admin: '管理员',
  superadmin: '超级管理员'
}

const typeColorMap = {
  info: 'blue',
  success: 'green',
  warning: 'orange',
  error: 'red'
}

const myMessages = computed(() => messageStore.myMessages(auth.currentUser?.id, auth.role))
const unreadCount = computed(() => messageStore.unreadCount(auth.currentUser?.id, auth.role))

const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

const markAsRead = (messageId) => {
  messageStore.markAsRead(messageId, auth.currentUser.id)
}

const markAllAsRead = () => {
  messageStore.markAllAsRead(auth.currentUser.id)
  message.success('已全部标记为已读')
}

const showSendModal = ref(false)
const sendFormRef = ref()

const sendForm = ref({
  scope: 'all',
  type: 'info',
  title: '',
  content: ''
})

const sendRules = {
  scope: [{ required: true, message: '请选择发送范围' }],
  title: [{ required: true, message: '请输入消息标题' }],
  content: [{ required: true, message: '请输入消息内容' }]
}

const handleSend = () => {
  if (!checkAuthTimeout()) return
  sendFormRef.value.validate().then(() => {
    if (sendForm.value.scope === 'all') {
      messageStore.sendToAll({
        senderId: auth.currentUser.id,
        senderName: auth.currentUser.name || auth.currentUser.username,
        senderRole: auth.role,
        title: sendForm.value.title,
        content: sendForm.value.content,
        type: sendForm.value.type
      })
    } else {
      messageStore.sendToRole(sendForm.value.scope, {
        senderId: auth.currentUser.id,
        senderName: auth.currentUser.name || auth.currentUser.username,
        senderRole: auth.role,
        title: sendForm.value.title,
        content: sendForm.value.content,
        type: sendForm.value.type
      })
    }
    message.success('消息发送成功')
    showSendModal.value = false
    sendForm.value = { scope: 'all', type: 'info', title: '', content: '' }
  })
}
</script>

<style scoped>
.is-read {
  opacity: 0.7;
}
</style>
