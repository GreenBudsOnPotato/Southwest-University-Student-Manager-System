<template>
  <a-row :gutter="16">
    <a-col :xs="24" :lg="10">
      <a-card title="基本信息">
        <a-descriptions :column="1" bordered size="small">
          <a-descriptions-item label="角色">
            <a-tag :color="roleColorMap[auth.role]">{{ roleLabelMap[auth.role] }}</a-tag>
          </a-descriptions-item>

          <template v-if="auth.role === 'student'">
            <a-descriptions-item label="姓名">{{ studentInfo?.name }}</a-descriptions-item>
            <a-descriptions-item label="学号">{{ studentInfo?.id }}</a-descriptions-item>
            <a-descriptions-item label="学院">{{ studentInfo?.college }}</a-descriptions-item>
            <a-descriptions-item label="专业">{{ studentInfo?.major }}</a-descriptions-item>
            <a-descriptions-item label="年级/班级">
              {{ studentInfo?.grade }}{{ studentInfo?.class }}
            </a-descriptions-item>
          </template>

          <template v-else-if="auth.role === 'teacher'">
            <a-descriptions-item label="姓名">{{ auth.currentUser?.name }}</a-descriptions-item>
            <a-descriptions-item label="工号">{{ auth.currentUser?.teacherId || '未设置' }}</a-descriptions-item>
            <a-descriptions-item label="教学班级">
              <a-space wrap>
                <a-tag v-for="c in boundClassLabels" :key="c">{{ c }}</a-tag>
                <span v-if="!boundClassLabels.length" style="color: #999">尚未绑定，请前往「教学管理」页面绑定</span>
              </a-space>
            </a-descriptions-item>
            <a-descriptions-item label="教学学科">
              <a-space wrap>
                <a-tag v-for="s in boundSubjectLabels" :key="s" color="blue">{{ s }}</a-tag>
                <span v-if="!boundSubjectLabels.length" style="color: #999">尚未绑定，请前往「教学管理」页面绑定</span>
              </a-space>
            </a-descriptions-item>
          </template>

          <template v-else>
            <a-descriptions-item label="姓名">{{ auth.currentUser?.name }}</a-descriptions-item>
          </template>

          <a-descriptions-item label="用户名">{{ auth.currentUser?.username }}</a-descriptions-item>
          <a-descriptions-item label="邮箱">{{ auth.currentUser?.email || '未设置' }}</a-descriptions-item>
        </a-descriptions>
      </a-card>
    </a-col>

    <a-col :xs="24" :lg="14">
      <a-card title="修改账号信息" style="margin-top: 0">
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" @finish="handleSave">
          <a-form-item label="用户名" name="username">
            <a-input v-model:value="form.username" placeholder="登录用户名" />
          </a-form-item>
          <a-form-item label="邮箱" name="email">
            <a-input v-model:value="form.email" placeholder="邮箱" />
          </a-form-item>
          <a-form-item label="新密码" name="password" extra="留空表示不修改密码">
            <a-input-password v-model:value="form.password" placeholder="如需修改密码请填写新密码" />
          </a-form-item>
          <a-form-item label="确认新密码" name="confirmPassword">
            <a-input-password v-model:value="form.confirmPassword" placeholder="再次输入新密码" />
          </a-form-item>
          <a-form-item>
            <a-button type="primary" html-type="submit" :loading="saving">保存修改</a-button>
          </a-form-item>
        </a-form>
      </a-card>
    </a-col>
  </a-row>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { message } from 'ant-design-vue'
import { useAuthStore } from '../stores/auth.js'
import { useUserStore } from '../stores/users.js'
import { useStudentStore } from '../stores/students.js'
import { useClassStore } from '../stores/classes.js'
import { useSubjectStore } from '../stores/subjects.js'
import { checkAuthTimeout } from '../utils/authCheck.js'

const auth = useAuthStore()
const userStore = useUserStore()
const studentStore = useStudentStore()
const classStore = useClassStore()
const subjectStore = useSubjectStore()

const roleLabelMap = { student: '学生', teacher: '教师', admin: '管理员', superadmin: '超级管理员' }
const roleColorMap = { student: 'blue', teacher: 'green', admin: 'orange', superadmin: 'red' }

const studentInfo = computed(() =>
  auth.role === 'student' && auth.currentUser?.studentId
    ? studentStore.getById(auth.currentUser.studentId)
    : null
)

const boundClassLabels = computed(() => {
  const ids = auth.currentUser?.boundClasses || []
  return ids.map((id) => {
    const cls = classStore.classes.find((c) => c.id === id)
    return cls ? `${cls.grade}${cls.className}` : id
  })
})

const boundSubjectLabels = computed(() => {
  const keys = auth.currentUser?.boundSubjects || []
  return keys.map((k) => subjectStore.getSubjectLabel(k))
})

const formRef = ref()
const saving = ref(false)
const form = reactive({ username: '', email: '', password: '', confirmPassword: '' })

watch(
  () => auth.currentUser,
  (user) => {
    if (user) {
      form.username = user.username
      form.email = user.email || ''
      form.password = ''
      form.confirmPassword = ''
    }
  },
  { immediate: true }
)

const validateConfirmPassword = async (_rule, value) => {
  if (form.password && value !== form.password) {
    return Promise.reject('两次输入的密码不一致')
  }
  return Promise.resolve()
}

const rules = {
  username: [{ required: true, message: '请输入用户名' }],
  confirmPassword: [{ validator: validateConfirmPassword }]
}

const handleSave = () => {
  if (!checkAuthTimeout()) return
  const userId = auth.currentUser?.id
  if (!userId) return

  if (userStore.isUsernameTaken(form.username, userId)) {
    message.error('该用户名已被占用')
    return
  }

  saving.value = true
  setTimeout(() => {
    const patch = { username: form.username, email: form.email }
    if (form.password) {
      patch.password = form.password
    }
    userStore.update(userId, patch)
    form.password = ''
    form.confirmPassword = ''
    saving.value = false
    message.success('保存成功')
  }, 300)
}
</script>
