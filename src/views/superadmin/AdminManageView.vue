<template>
  <a-card title="管理员管理">
    <template #extra>
      <a-button type="primary" @click="handleAdd">
        <template #icon><plus-outlined /></template>
        添加管理员
      </a-button>
    </template>

    <a-alert
      type="warning"
      show-icon
      style="margin-bottom: 16px"
      message="仅超级管理员可以在此添加或删除「管理员」与「超级管理员」账号"
    />

    <a-table :columns="columns" :data-source="adminList" row-key="id" bordered :pagination="pagination" @pagination-change="handlePaginationChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'role'">
          <a-tag :color="record.role === 'superadmin' ? 'red' : 'orange'">
            {{ record.role === 'superadmin' ? '超级管理员' : '管理员（班主任/辅导员）' }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleEdit(record)">
              <template #icon><edit-outlined /></template>
              编辑
            </a-button>
            <a-popconfirm
              title="确定要删除该账号吗？"
              ok-text="确定"
              cancel-text="取消"
              :disabled="record.id === auth.currentUser?.id"
              @confirm="handleDelete(record)"
            >
              <a-button type="link" danger size="small" :disabled="record.id === auth.currentUser?.id">
                <template #icon><delete-outlined /></template>
                删除
              </a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal
      :title="isEdit ? '编辑管理员' : '添加管理员'"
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
        <a-form-item label="账号类型" name="role">
          <a-radio-group v-model:value="form.role">
            <a-radio value="admin">管理员（班主任/辅导员）</a-radio>
            <a-radio value="superadmin">超级管理员</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="用户名" name="username">
          <a-input v-model:value="form.username" placeholder="登录用户名" />
        </a-form-item>
        <a-form-item :label="isEdit ? '重置密码（留空表示不修改）' : '密码'" name="password">
          <a-input-password v-model:value="form.password" placeholder="请输入密码" />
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
import { useAuthStore } from '../../stores/auth.js'
import { checkAuthTimeout } from '../../utils/authCheck.js'

const userStore = useUserStore()
const auth = useAuthStore()

const pagination = ref({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50']
})

const adminList = computed(() =>
  userStore.users.filter((u) => u.role === 'admin' || u.role === 'superadmin')
)

const columns = [
  { title: '姓名', dataIndex: 'name', key: 'name', width: 100 },
  { title: '用户名', dataIndex: 'username', key: 'username', width: 120 },
  { title: '角色', key: 'role', width: 180 },
  { title: '邮箱', dataIndex: 'email', key: 'email', width: 160 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' }
]

const formVisible = ref(false)
const formRef = ref()
const isEdit = ref(false)
const editingId = ref(null)

const defaultForm = () => ({ name: '', role: 'admin', username: '', password: '', email: '' })
const form = ref(defaultForm())

const rules = computed(() => ({
  name: [{ required: true, message: '请输入姓名' }],
  role: [{ required: true, message: '请选择账号类型' }],
  username: [{ required: true, message: '请输入用户名' }],
  password: isEdit.value ? [] : [{ required: true, message: '请输入密码' }]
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
  form.value = { name: record.name, role: record.role, username: record.username, password: '', email: record.email || '' }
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
      const patch = { name: form.value.name, role: form.value.role, username: form.value.username, email: form.value.email }
      if (form.value.password) patch.password = form.value.password
      userStore.update(editingId.value, patch)
      message.success('保存成功')
    } else {
      const result = userStore.createAccount({
        role: form.value.role,
        name: form.value.name,
        username: form.value.username,
        password: form.value.password,
        email: form.value.email
      })
      if (!result.ok) {
        message.error(result.message)
        return
      }
      message.success('添加成功')
    }
    formVisible.value = false
  })
}

const handleDelete = (record) => {
  if (!checkAuthTimeout()) return
  if (record.id === auth.currentUser?.id) {
    message.error('不能删除当前登录账号')
    return
  }
  userStore.remove(record.id)
  message.success('删除成功')
}

const handlePaginationChange = (paginationData) => {
  pagination.value = paginationData
}
</script>
