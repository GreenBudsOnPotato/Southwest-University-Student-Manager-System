<template>
  <a-card title="教师管理">
    <template #extra>
      <a-button type="primary" @click="handleAdd">
        <template #icon><plus-outlined /></template>
        添加教师
      </a-button>
    </template>

    <a-table :columns="columns" :data-source="teacherList" row-key="id" bordered :pagination="pagination" :scroll="{ x: 1000 }" @pagination-change="handlePaginationChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'boundClasses'">
          <a-space wrap>
            <a-tag v-for="c in classLabels(record.boundClasses)" :key="c">{{ c }}</a-tag>
            <span v-if="!record.boundClasses?.length" style="color: #999">未绑定</span>
          </a-space>
        </template>
        <template v-else-if="column.key === 'boundSubjects'">
          <a-space wrap>
            <a-tag v-for="s in subjectLabels(record.boundSubjects)" :key="s" color="blue">{{ s }}</a-tag>
            <span v-if="!record.boundSubjects?.length" style="color: #999">未绑定</span>
          </a-space>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleEdit(record)">
              <template #icon><edit-outlined /></template>
              编辑
            </a-button>
            <a-popconfirm title="确定要删除该教师账号吗？" ok-text="确定" cancel-text="取消" @confirm="handleDelete(record)">
              <a-button type="link" danger size="small">
                <template #icon><delete-outlined /></template>
                删除
              </a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal
      :title="isEdit ? '编辑教师' : '添加教师'"
      :open="formVisible"
      ok-text="保存"
      cancel-text="取消"
      @ok="handleSave"
      @cancel="formVisible = false"
    >
      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
        <a-form-item label="姓名" name="name">
          <a-input v-model:value="form.name" placeholder="请输入姓名" />
        </a-form-item>
        <a-form-item label="工号" name="teacherId">
          <a-input v-model:value="form.teacherId" placeholder="请输入工号（格式：9900000+入职年份+顺序号）" :disabled="isEdit" />
        </a-form-item>
        <a-form-item label="用户名" name="username">
          <a-input v-model:value="form.username" placeholder="登录用户名" />
        </a-form-item>
        <a-form-item :label="isEdit ? '重置密码（留空表示不修改）' : '密码（留空则默认工号）'" name="password">
          <a-input-password v-model:value="form.password" placeholder="留空则默认使用工号作为密码" />
        </a-form-item>
        <a-form-item label="邮箱" name="email">
          <a-input v-model:value="form.email" placeholder="邮箱（选填）" />
        </a-form-item>
        <a-form-item label="教学班级" name="boundClasses">
          <a-select v-model:value="form.boundClasses" mode="multiple" :options="classOptions" placeholder="选择教学班级" />
        </a-form-item>
        <a-form-item label="教学学科" name="boundSubjects">
          <a-select v-model:value="form.boundSubjects" mode="multiple" :options="subjectOptions" placeholder="选择教学学科" />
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
import { useClassStore } from '../../stores/classes.js'
import { useMessageStore } from '../../stores/messages.js'
import { useAuthStore } from '../../stores/auth.js'
import { useSubjectStore } from '../../stores/subjects.js'
import { useConfigStore } from '../../stores/config.js'
import { checkAuthTimeout } from '../../utils/authCheck.js'

const userStore = useUserStore()
const classStore = useClassStore()
const messageStore = useMessageStore()
const auth = useAuthStore()
const subjectStore = useSubjectStore()
const configStore = useConfigStore()

const pagination = ref({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50']
})

const teacherList = computed(() => userStore.users.filter((u) => u.role === 'teacher'))

const classOptions = computed(() =>
  classStore.classes.map((c) => ({ label: `${c.grade}${c.className}`, value: c.id }))
)
const subjectOptions = computed(() =>
  subjectStore.subjects.map((s) => ({ label: s.label, value: s.key }))
)

const classLabels = (ids = []) =>
  ids.map((id) => {
    const cls = classStore.classes.find((c) => c.id === id)
    return cls ? `${cls.grade}${cls.className}` : id
  })
const subjectLabels = (keys = []) => keys.map((k) => subjectStore.getSubjectLabel(k))

const columns = [
  { title: '姓名', dataIndex: 'name', key: 'name', width: 100 },
  { title: '工号', dataIndex: 'teacherId', key: 'teacherId', width: 140 },
  { title: '用户名', dataIndex: 'username', key: 'username', width: 120 },
  { title: '邮箱', dataIndex: 'email', key: 'email', width: 160 },
  { title: '教学班级', key: 'boundClasses', width: 220 },
  { title: '教学学科', key: 'boundSubjects', width: 260 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' }
]

const formVisible = ref(false)
const formRef = ref()
const isEdit = ref(false)
const editingId = ref(null)

const defaultForm = () => ({
  name: '',
  teacherId: '',
  username: '',
  password: '',
  email: '',
  boundClasses: [],
  boundSubjects: []
})
const form = ref(defaultForm())

const rules = computed(() => ({
  name: [{ required: true, message: '请输入姓名' }],
  teacherId: [{ required: !isEdit.value, message: '请输入工号' }],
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
    name: record.name,
    teacherId: record.teacherId || '',
    username: record.username,
    password: '',
    email: record.email || '',
    boundClasses: [...(record.boundClasses || [])],
    boundSubjects: [...(record.boundSubjects || [])]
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
      const patch = {
        name: form.value.name,
        username: form.value.username,
        email: form.value.email,
        boundClasses: form.value.boundClasses,
        boundSubjects: form.value.boundSubjects
      }
      if (form.value.password) patch.password = form.value.password
      userStore.update(editingId.value, patch)
      message.success('保存成功')

      const teacherUser = userStore.getById(editingId.value)
      if (teacherUser) {
        const classNames = classLabels(form.value.boundClasses).join('、') || '无'
        const subjectNames = subjectLabels(form.value.boundSubjects).join('、') || '无'
        messageStore.sendMessage({
          senderId: auth.currentUser.id,
          senderName: auth.currentUser.name || auth.currentUser.username,
          senderRole: auth.role,
          recipientIds: [editingId.value],
          title: '教师信息已更新',
          content: `您的教师信息已被管理员更新，姓名：${form.value.name}，用户名：${form.value.username}，教学班级：${classNames}，教学学科：${subjectNames}。`,
          type: 'info'
        })
      }
    } else {
      const result = userStore.createAccount({
        role: 'teacher',
        name: form.value.name,
        teacherId: form.value.teacherId,
        username: form.value.username,
        password: form.value.password,
        email: form.value.email,
        boundClasses: form.value.boundClasses,
        boundSubjects: form.value.boundSubjects
      })
      if (!result.ok) {
        message.error(result.message)
        return
      }
      message.success('添加成功')

      const newTeacher = userStore.users.find((u) => u.username === form.value.username)
      if (newTeacher) {
        const classNames = classLabels(form.value.boundClasses).join('、') || '无'
        const subjectNames = subjectLabels(form.value.boundSubjects).join('、') || '无'
        const defaultPassword = form.value.password || newTeacher.teacherId || form.value.name
        messageStore.sendMessage({
          senderId: auth.currentUser.id,
          senderName: auth.currentUser.name || auth.currentUser.username,
          senderRole: auth.role,
          recipientIds: [newTeacher.id],
          title: '教师账号已创建',
          content: `管理员已为您创建教师账号，姓名：${form.value.name}，工号：${newTeacher.teacherId || '未设置'}，用户名：${form.value.username}，密码：${defaultPassword}，教学班级：${classNames}，教学学科：${subjectNames}。`,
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
