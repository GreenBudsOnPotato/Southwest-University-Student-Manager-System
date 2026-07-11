<template>
  <a-space direction="vertical" size="large" style="display: flex; width: 100%">
    <student-stats :students="studentStore.students" />

    <a-card>
      <template #title>学生成绩列表</template>
      <template #extra>
        <a-space>
          <a-popconfirm
            title="确定要清空当前数据并恢复为初始示例数据吗？"
            ok-text="确定"
            cancel-text="取消"
            @confirm="handleResetDemo"
          >
            <a-button>
              <template #icon><redo-outlined /></template>
              重置示例数据
            </a-button>
          </a-popconfirm>
          <a-button type="primary" @click="handleAdd">
            <template #icon><plus-outlined /></template>
            添加学生
          </a-button>
        </a-space>
      </template>

      <student-table :data-source="studentStore.students" @edit="handleEdit" @delete="handleDelete" />
    </a-card>

    <student-form
      v-model:open="formVisible"
      :edit-data="currentEditData"
      @ok="handleFormOk"
      @cancel="formVisible = false"
    />
  </a-space>
</template>

<script setup>
import { ref } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, RedoOutlined } from '@ant-design/icons-vue'
import StudentTable from '../../components/StudentTable.vue'
import StudentForm from '../../components/StudentForm.vue'
import StudentStats from '../../components/StudentStats.vue'
import { useStudentStore } from '../../stores/students.js'
import { useUserStore } from '../../stores/users.js'
import { useMessageStore } from '../../stores/messages.js'
import { useAuthStore } from '../../stores/auth.js'
import { useSubjectStore } from '../../stores/subjects.js'
import { checkAuthTimeout } from '../../utils/authCheck.js'

const studentStore = useStudentStore()
const userStore = useUserStore()
const messageStore = useMessageStore()
const auth = useAuthStore()
const subjectStore = useSubjectStore()

const formVisible = ref(false)
const currentEditData = ref(null)

const handleAdd = () => {
  currentEditData.value = null
  formVisible.value = true
}

const handleEdit = (record) => {
  currentEditData.value = record
  formVisible.value = true
}

const handleDelete = (id) => {
  if (!checkAuthTimeout()) return
  studentStore.remove(id)
  message.success('删除成功')
}

const handleFormOk = (data) => {
  if (!checkAuthTimeout()) return
  if (currentEditData.value) {
    studentStore.update(currentEditData.value.id, data)
    message.success('修改成功')

    const studentUser = userStore.users.find((u) => u.role === 'student' && u.studentId === data.id)
    if (studentUser) {
      const infoChanged = data.name !== currentEditData.value.name ||
                          data.college !== currentEditData.value.college ||
                          data.major !== currentEditData.value.major ||
                          data.grade !== currentEditData.value.grade ||
                          data.class !== currentEditData.value.class

      if (infoChanged) {
        messageStore.sendMessage({
          senderId: auth.currentUser.id,
          senderName: auth.currentUser.name || auth.currentUser.username,
          senderRole: auth.role,
          recipientIds: [studentUser.id],
          title: '学生信息已更新',
          content: `您的学生信息已被管理员更新，学号：${data.id}，姓名：${data.name}，学院：${data.college}，专业：${data.major}，年级：${data.grade}，班级：${data.class}。`,
          type: 'info'
        })
      }

      const scoreChanges = subjectStore.subjects.filter((s) => data[s.key] !== currentEditData.value[s.key])
      if (scoreChanges.length > 0) {
        const changeDetails = scoreChanges.map((s) => `${subjectStore.getSubjectLabel(s.key)}: ${currentEditData.value[s.key]} → ${data[s.key]}`).join('、')
        messageStore.sendMessage({
          senderId: auth.currentUser.id,
          senderName: auth.currentUser.name || auth.currentUser.username,
          senderRole: auth.role,
          recipientIds: [studentUser.id],
          title: '成绩已更新',
          content: `您的成绩已被管理员更新，学号：${data.id}，姓名：${data.name}。更新详情：${changeDetails}。`,
          type: 'info'
        })
      }
    }
  } else {
    const exists = studentStore.students.some((s) => s.id === data.id)
    if (exists) {
      message.error('该学号已存在，请重新输入')
      return
    }
    studentStore.add(data)
    message.success('添加成功')

    const studentUser = userStore.users.find((u) => u.role === 'student' && u.studentId === data.id)
    if (studentUser) {
      messageStore.sendMessage({
        senderId: auth.currentUser.id,
        senderName: auth.currentUser.name || auth.currentUser.username,
        senderRole: auth.role,
        recipientIds: [studentUser.id],
        title: '学生信息已添加',
        content: `管理员已为您添加学生信息，学号：${data.id}，姓名：${data.name}，学院：${data.college}，专业：${data.major}，年级：${data.grade}，班级：${data.class}。`,
        type: 'success'
      })
    }
  }
  formVisible.value = false
}

const handleResetDemo = () => {
  studentStore.resetToDemo()
  message.success('已恢复为初始示例数据')
}
</script>
