<template>
  <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #f0f2f5; padding: 24px 0">
    <a-card style="width: 460px" :bordered="false">
      <template #cover>
        <div style="text-align: center; padding-top: 32px">
          <img :src="logo" alt="校徽" style="height: 64px; width: 64px" />
        </div>
      </template>

      <a-typography-title :level="3" style="text-align: center; margin-bottom: 24px">
        注册账号
      </a-typography-title>

      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" @finish="handleRegister">
        <a-form-item label="账号类型" name="role">
          <a-radio-group v-model:value="form.role" button-style="solid" @change="handleRoleChange">
            <a-radio-button value="student">学生</a-radio-button>
            <a-radio-button value="teacher">教师</a-radio-button>
          </a-radio-group>
        </a-form-item>

        <template v-if="form.role === 'student'">
          <a-form-item label="选择学号" name="studentId">
            <a-select
              v-model:value="form.studentId"
              show-search
              placeholder="请选择您的学号（未被绑定过账号的学生）"
              :filter-option="filterStudentOption"
              :options="unboundStudentOptions"
            />
          </a-form-item>
          <a-alert
            v-if="selectedStudent"
            type="success"
            show-icon
            style="margin-bottom: 16px"
            :message="`确认身份：${selectedStudent.name}（${selectedStudent.college} ${selectedStudent.major} ${selectedStudent.grade}${selectedStudent.class}）`"
          />
        </template>

        <template v-else>
          <a-form-item label="姓名" name="name">
            <a-input v-model:value="form.name" placeholder="请输入您的姓名" />
          </a-form-item>
          <a-form-item label="工号" name="teacherId">
            <a-input v-model:value="form.teacherId" placeholder="请输入工号" />
          </a-form-item>
          <a-alert
            type="info"
            show-icon
            style="margin-bottom: 16px"
            message="注册后需等待管理员审核通过才能登录"
          />
        </template>

        <a-form-item label="用户名" name="username">
          <a-input v-model:value="form.username" placeholder="请输入登录用户名" />
        </a-form-item>
        <a-form-item label="密码" name="password">
          <a-input-password v-model:value="form.password" placeholder="请输入密码" />
        </a-form-item>
        <a-form-item label="确认密码" name="confirmPassword">
          <a-input-password v-model:value="form.confirmPassword" placeholder="请再次输入密码" />
        </a-form-item>
        <a-form-item label="邮箱（选填）" name="email">
          <a-input v-model:value="form.email" placeholder="请输入邮箱" />
        </a-form-item>

        <a-form-item>
          <div id="captcha-register" style="width: 100%; display: flex; justify-content: center;"></div>
        </a-form-item>

        <a-form-item>
          <a-button type="primary" html-type="submit" block size="large" :loading="loading">
            注册
          </a-button>
        </a-form-item>
      </a-form>

      <a-typography-text type="secondary">
        已有账号？<router-link to="/login">返回登录</router-link>
      </a-typography-text>
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { useUserStore } from '../stores/users.js'
import { useStudentStore } from '../stores/students.js'
import { useConfigStore } from '../stores/config.js'
import logo from '../assets/logo.png'

const router = useRouter()
const userStore = useUserStore()
const studentStore = useStudentStore()
const configStore = useConfigStore()

const formRef = ref()
const loading = ref(false)
const captchaVerified = ref(false)
let captchaInstance = null

const form = reactive({
  role: 'student',
  studentId: undefined,
  name: '',
  teacherId: '',
  username: '',
  password: '',
  confirmPassword: '',
  email: ''
})

const boundStudentIds = computed(
  () => new Set(userStore.users.filter((u) => u.role === 'student').map((u) => u.studentId))
)

const unboundStudentOptions = computed(() =>
  studentStore.students
    .filter((s) => !boundStudentIds.value.has(s.id))
    .map((s) => ({ label: `${s.id} - ${s.name}`, value: s.id }))
)

const selectedStudent = computed(() =>
  form.studentId ? studentStore.getById(form.studentId) : null
)

const filterStudentOption = (input, option) =>
  option.label.toLowerCase().includes(input.toLowerCase())

const validateConfirmPassword = async (_rule, value) => {
  if (value !== form.password) {
    return Promise.reject('两次输入的密码不一致')
  }
  return Promise.resolve()
}

const rules = computed(() => ({
  role: [{ required: true, message: '请选择账号类型' }],
  studentId: form.role === 'student' ? [{ required: true, message: '请选择学号' }] : [],
  name: form.role === 'teacher' ? [{ required: true, message: '请输入姓名' }] : [],
  teacherId: form.role === 'teacher' ? [{ required: true, message: '请输入工号' }] : [],
  username: [{ required: true, message: '请输入用户名' }],
  password: [{ required: true, message: '请输入密码' }, ...configStore.getPasswordRules()],
  confirmPassword: [
    { required: true, message: '请再次输入密码' },
    { validator: validateConfirmPassword }
  ]
}))

const handleRoleChange = () => {
  form.studentId = undefined
  form.name = ''
  form.teacherId = ''
  formRef.value?.clearValidate()
}

const loadGeetestScript = () => {
  return new Promise((resolve) => {
    if (window.initGeetest4) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = 'https://static.geetest.com/v4/gt4.js'
    script.async = true
    script.onload = () => {
      resolve()
    }
    script.onerror = () => {
      message.warning('验证码加载失败，请检查网络')
      resolve()
    }
    document.head.appendChild(script)
  })
}

const initCaptcha = async () => {
  await loadGeetestScript()
  if (window.initGeetest4) {
    window.initGeetest4(
      {
        captchaId: 'b6888e78490b8b965652d262de4e1410',
        width: '100%'
      },
      (captcha) => {
        captchaInstance = captcha
        captcha.appendTo('#captcha-register')
        captcha.onReady(() => {
        })
        captcha.onSuccess(() => {
          captchaVerified.value = true
        })
        captcha.onError(() => {
          captchaVerified.value = false
        })
      }
    )
  }
}

const handleRegister = () => {
  if (!captchaVerified.value) {
    message.error('请完成验证码验证')
    captchaInstance?.reset()
    return
  }
  loading.value = true
  setTimeout(() => {
    const result = userStore.register({
      username: form.username,
      password: form.password,
      email: form.email,
      role: form.role,
      name: form.name,
      studentId: form.studentId,
      teacherId: form.teacherId
    })
    loading.value = false
    if (!result.ok) {
      message.error(result.message)
      captchaVerified.value = false
      captchaInstance?.reset()
      return
    }
    message.success('注册成功，请等待管理员审核通过后再登录')
    router.push('/login')
  }, 300)
}

onMounted(() => {
  initCaptcha()
})

onUnmounted(() => {
  captchaInstance = null
})
</script>