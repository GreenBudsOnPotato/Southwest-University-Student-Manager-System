<template>
  <a-card title="学生账号管理">
    <template #extra>
      <a-space>
        <a-input-search v-model:value="searchText" placeholder="搜索用户名或学号" allow-clear style="width: 240px" />
        <a-button type="primary" @click="handleAdd">
          <template #icon><plus-outlined /></template>
          创建账号
        </a-button>
      </a-space>
    </template>

    <a-table :columns="columns" :data-source="filteredList" row-key="id" bordered :pagination="pagination" @pagination-change="handlePaginationChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'studentInfo'">
          <a-descriptions :column="1" size="small">
            <a-descriptions-item label="学号">{{ record.studentId || '-' }}</a-descriptions-item>
            <a-descriptions-item label="姓名">{{ studentInfo(record.studentId)?.name || '-' }}</a-descriptions-item>
            <a-descriptions-item label="班级">{{ studentInfo(record.studentId)?.grade }}{{ studentInfo(record.studentId)?.class || '-' }}</a-descriptions-item>
          </a-descriptions>
        </template>
        <template v-else-if="column.key === 'status'">
          <a-tag :color="record.approved ? 'green' : 'orange'">{{ record.approved ? '已审核' : '待审核' }}</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleEdit(record)">
              <template #icon><edit-outlined /></template>
              编辑
            </a-button>
            <a-popconfirm title="确定要删除该账号吗？" ok-text="确定" cancel-text="取消" @confirm="handleDelete(record)">
              <a-button type="link" danger size="small">
                <template #icon><delete-outlined /></template>
                删除
              </a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal :title="isEdit ? '编辑学生账号' : '创建学生账号'" :open="formVisible" ok-text="保存" cancel-text="取消" @ok="handleSave" @cancel="formVisible = false">
      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
        <a-form-item label="学号" name="studentId">
          <a-select v-model:value="form.studentId" show-search :options="unboundStudentOptions" placeholder="选择学号" />
        </a-form-item>
        <a-form-item label="用户名" name="username">
          <a-input v-model:value="form.username" placeholder="登录用户名" />
        </a-form-item>
        <a-form-item :label="isEdit ? '重置密码（留空表示不修改）' : '密码（留空则默认学号）'" name="password">
          <a-input-password v-model:value="form.password" placeholder="留空则默认使用学号作为密码" />
        </a-form-item>
        <a-form-item label="邮箱" name="email">
          <a-input v-model:value="form.email" placeholder="邮箱（选填）" />
        </a-form-item>
      </a-form>
    </a-modal>
  </a-card>
</template>

<script setup>
import { ref, computed } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons-vue'
import { useUserStore } from '../../stores/users.js'
import { useStudentStore } from '../../stores/students.js'
import { useMessageStore } from '../../stores/messages.js'
import { useAuthStore } from '../../stores/auth.js'
import { useConfigStore } from '../../stores/config.js'
import { checkAuthTimeout } from '../../utils/authCheck.js'

const userStore = useUserStore()
const studentStore = useStudentStore()
const messageStore = useMessageStore()
const auth = useAuthStore()
const configStore = useConfigStore()

const searchText = ref('')
const pagination = ref({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50']
})

const studentList = computed(() => userStore.users.filter((u) => u.role === 'student'))

const filteredList = computed(() => {
  let list = studentList.value
  if (searchText.value) {
    const text = searchText.value.trim().toLowerCase()
    list = list.filter((u) => u.username.toLowerCase().includes(text) || u.studentId?.includes(text))
  }
  return list
})

const boundStudentIds = computed(() => new Set(studentList.value.map((u) => u.studentId)))

const unboundStudentOptions = computed(() =>
  studentStore.students
    .filter((s) => !boundStudentIds.value.has(s.id) || (isEdit.value && s.id === form.value.studentId))
    .map((s) => ({ label: `${s.id} - ${s.name}`, value: s.id }))
)

const studentInfo = (studentId) => studentStore.getById(studentId)

const columns = [
  { title: '用户名', dataIndex: 'username', key: 'username', width: 120 },
  { title: '学生信息', key: 'studentInfo', width: 280 },
  { title: '邮箱', dataIndex: 'email', key: 'email', width: 160 },
  { title: '状态', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' }
]

const formVisible = ref(false)
const formRef = ref()
const isEdit = ref(false)
const editingId = ref(null)

const defaultForm = () => ({
  studentId: undefined,
  username: '',
  password: '',
  email: ''
})
const form = ref(defaultForm())

const rules = computed(() => ({
  studentId: [{ required: true, message: '请选择学号' }],
  username: [{ required: true, message: '请输入用户名' }],
  password: isEdit.value ? [] : [...configStore.getPasswordRules()]
}))

const handleAdd = () => {
  isEdit.value = false
  editingId.value = null
  form.value = defaultForm()
  formVisible.value = true
}

const handleEdit = (record) => {
  isEdit.value = true
  editingId.value = record.id
  form.value = {
    studentId: record.studentId,
    username: record.username,
    password: '',
    email: record.email || ''
  }
  formVisible.value = true
}

const handleSave = () => {
  if (!checkAuthTimeout()) return
  formRef.value.validate().then(() => {
    if (isEdit.value) {
      if (userStore.isUsernameTaken(form.value.username, editingId.value)) {
        message.error('该用户名已被占用')
        return
      }
      const currentUser = userStore.getById(editingId.value)
      if (currentUser.studentId !== form.value.studentId) {
        if (userStore.users.some((u) => u.studentId === form.value.studentId && u.id !== editingId.value)) {
          message.error('该学号已被其他账号绑定')
          return
        }
      }
      const patch = {
        username: form.value.username,
        email: form.value.email,
        studentId: form.value.studentId
      }
      if (form.value.password) patch.password = form.value.password
      userStore.update(editingId.value, patch)
      message.success('保存成功')

      const studentUser = userStore.getById(editingId.value)
      if (studentUser) {
        messageStore.sendMessage({
          senderId: auth.currentUser.id,
          senderName: auth.currentUser.name || auth.currentUser.username,
          senderRole: auth.role,
          recipientIds: [editingId.value],
          title: '学生账号信息已更新',
          content: `您的学生账号信息已被管理员更新，用户名：${form.value.username}，邮箱：${form.value.email || '未设置'}。`,
          type: 'info'
        })
      }
    } else {
      const result = userStore.createAccount({
        role: 'student',
        name: studentInfo(form.value.studentId)?.name || '',
        username: form.value.username,
        password: form.value.password,
        email: form.value.email,
        studentId: form.value.studentId
      })
      if (!result.ok) {
        message.error(result.message)
        return
      }
      message.success('创建成功')

      const newStudent = userStore.users.find((u) => u.username === form.value.username)
      if (newStudent) {
        const studentInfoData = studentInfo(form.value.studentId)
        const defaultPassword = form.value.password || form.value.studentId
        messageStore.sendMessage({
          senderId: auth.currentUser.id,
          senderName: auth.currentUser.name || auth.currentUser.username,
          senderRole: auth.role,
          recipientIds: [newStudent.id],
          title: '学生账号已创建',
          content: `管理员已为您创建学生账号，学号：${form.value.studentId}，姓名：${studentInfoData?.name || '未知'}，用户名：${form.value.username}，密码：${defaultPassword}。请等待管理员审核后即可登录。`,
          type: 'success'
        })
      }
    }
    formVisible.value = false
  })
}

const handleDelete = (record) => {
  if (!checkAuthTimeout()) return
  userStore.remove(record.id)
  message.success('删除成功')
}

const handlePaginationChange = (paginationData) => {
  pagination.value = paginationData
}
</script>
