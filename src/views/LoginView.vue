<template>
  <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #f0f2f5">
    <a-card style="width: 400px" :bordered="false">
      <template #cover>
        <div style="text-align: center; padding-top: 32px">
          <img :src="logo" alt="校徽" style="height: 72px; width: 72px" />
        </div>
      </template>

      <a-typography-title :level="3" style="text-align: center; margin-bottom: 4px">
        西南大学学生成绩管理系统
      </a-typography-title>
      <a-typography-text type="secondary" style="display: block; text-align: center; margin-bottom: 24px">
        账号登录
      </a-typography-text>

      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" @finish="handleLogin">
        <a-form-item label="账号" name="username">
          <a-input v-model:value="form.username" placeholder="用户名/学号/工号/姓名/邮箱" size="large">
            <template #prefix><user-outlined /></template>
          </a-input>
        </a-form-item>
        <a-form-item label="密码" name="password">
          <a-input-password v-model:value="form.password" placeholder="请输入密码" size="large">
            <template #prefix><lock-outlined /></template>
          </a-input-password>
        </a-form-item>

        <a-form-item>
          <div id="captcha-login" style="width: 100% ; display: flex; justify-content: center;" size="large"></div>
        </a-form-item>

        <a-form-item>
          <a-button type="primary" html-type="submit" block size="large" :loading="loading">
            登录
          </a-button>
        </a-form-item>
      </a-form>

      <a-typography-text type="secondary">
        还没有账号？<router-link to="/register">立即注册</router-link>
      </a-typography-text>

      <a-alert
        style="margin-top: 16px"
        type="info"
        show-icon
        message="演示账号"
        description="超级管理员：admin / admin123　教师：teacher1 / teacher123　学生：student1 / student123"
      />
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { message } from 'ant-design-vue'
import { UserOutlined, LockOutlined } from '@ant-design/icons-vue'
import { useAuthStore } from '../stores/auth.js'
import logo from '../assets/logo.png'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const formRef = ref()
const loading = ref(false)
const captchaVerified = ref(false)
const captchaLoaded = ref(false)
let captchaInstance = null

const form = reactive({ username: '', password: '' })

const rules = {
  username: [{ required: true, message: '请输入账号' }],
  password: [{ required: true, message: '请输入密码' }]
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
      captchaLoaded.value = true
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
        captchaId: 'cdadbdc9b636cc7118b0393e51c78e8b',
        width: '100%'
      },
      (captcha) => {
        captchaInstance = captcha
        captcha.appendTo('#captcha-login')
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

const handleLogin = () => {
  if (!captchaVerified.value) {
    message.error('请完成验证码验证')
    captchaInstance?.reset()
    return
  }
  loading.value = true
  setTimeout(() => {
    const result = auth.login(form.username, form.password)
    loading.value = false
    if (!result.ok) {
      message.error(result.message)
      captchaVerified.value = false
      captchaInstance?.reset()
      return
    }
    message.success(`登录成功！欢迎${auth.currentUser.username}（${auth.currentUser.name || auth.currentUser.username}）`)
    const redirect = route.query.redirect
    router.push(redirect || auth.homeRouteForRole(result.role))
  }, 300)
}

onMounted(() => {
  initCaptcha()
  if (route.query.timeout === 'true') {
    message.error('登录已超时，请重新登录')
  }
})

onUnmounted(() => {
  captchaInstance = null
})
</script>