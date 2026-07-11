<template>
  <a-card title="注册审核">
    <template #extra>
      <a-badge :count="pendingCount" :overflow-count="99">
        <a-button @click="loadPending">
          <template #icon><reload-outlined /></template>
          刷新列表
        </a-button>
      </a-badge>
    </template>

    <a-empty v-if="!pendingList.length" description="暂无待审核的注册申请" />

    <a-table v-else :columns="columns" :data-source="pendingList" row-key="id" bordered :pagination="{ pageSize: 10, showSizeChanger: true }">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'role'">
          <a-tag :color="record.role === 'student' ? 'blue' : 'green'">{{ record.role === 'student' ? '学生' : '教师' }}</a-tag>
        </template>
        <template v-if="column.key === 'studentInfo'">
          <a-descriptions :column="1" size="small">
            <a-descriptions-item label="学号">{{ record.studentId || '-' }}</a-descriptions-item>
            <a-descriptions-item label="姓名">{{ studentInfo(record.studentId)?.name || '-' }}</a-descriptions-item>
            <a-descriptions-item label="班级">{{ studentInfo(record.studentId)?.grade }}{{ studentInfo(record.studentId)?.class || '-' }}</a-descriptions-item>
          </a-descriptions>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button type="primary" size="small" @click="handleApprove(record)">
              <template #icon><check-outlined /></template>
              通过
            </a-button>
            <a-popconfirm title="确定要拒绝该申请吗？" ok-text="确定" cancel-text="取消" @confirm="handleReject(record)">
              <a-button danger size="small">
                <template #icon><close-outlined /></template>
                拒绝
              </a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>
  </a-card>
</template>

<script setup>
import { ref, computed } from 'vue'
import { message } from 'ant-design-vue'
import { CheckOutlined, CloseOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import { useUserStore } from '../../stores/users.js'
import { useStudentStore } from '../../stores/students.js'
import { useMessageStore } from '../../stores/messages.js'
import { useAuthStore } from '../../stores/auth.js'
import { checkAuthTimeout } from '../../utils/authCheck.js'

const userStore = useUserStore()
const studentStore = useStudentStore()
const messageStore = useMessageStore()
const auth = useAuthStore()

const pendingList = computed(() => userStore.pendingUsers)
const pendingCount = computed(() => pendingList.value.length)

const studentInfo = (studentId) => studentStore.getById(studentId)

const columns = [
  { title: '账号类型', key: 'role', width: 100 },
  { title: '用户名', dataIndex: 'username', key: 'username', width: 120 },
  { title: '姓名', dataIndex: 'name', key: 'name', width: 100 },
  { title: '学生信息', key: 'studentInfo', width: 280 },
  { title: '邮箱', dataIndex: 'email', key: 'email', width: 160 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' }
]

const handleApprove = (record) => {
  if (!checkAuthTimeout()) return
  userStore.approve(record.id)
  message.success(`已通过 ${record.username} 的注册申请`)

  messageStore.sendMessage({
    senderId: auth.currentUser.id,
    senderName: auth.currentUser.name || auth.currentUser.username,
    senderRole: auth.role,
    recipientIds: [record.id],
    title: '注册审核通过',
    content: '恭喜您！您的注册申请已通过审核，现在可以登录系统了。',
    type: 'success'
  })
}

const handleReject = (record) => {
  if (!checkAuthTimeout()) return
  userStore.reject(record.id)
  message.success(`已拒绝 ${record.username} 的注册申请`)

  messageStore.sendMessage({
    senderId: auth.currentUser.id,
    senderName: auth.currentUser.name || auth.currentUser.username,
    senderRole: auth.role,
    recipientIds: [record.id],
    title: '注册审核未通过',
    content: '抱歉，您的注册申请未通过审核，请联系管理员了解详情。',
    type: 'error'
  })
}

const loadPending = () => {
  message.info(`当前有待审核申请 ${pendingCount.value} 条`)
}
</script>
