<template>
  <div>
    <a-page-header title="系统配置" />
    <a-card style="margin-top: 16px">
      <a-collapse v-model:activeKey="activeKey" :bordered="false">
        <a-collapse-panel key="timeout" header="登录超时设置">
          <a-form layout="vertical" :model="form" :rules="rules" ref="formRef">
            <a-form-item label="空闲超时">
              <a-space>
                <a-switch v-model:checked="form.idleTimeoutEnabled" />
                <span>{{ form.idleTimeoutEnabled ? '开启' : '关闭' }}</span>
              </a-space>
            </a-form-item>
            <a-form-item label="空闲超时时间（秒）" name="idleTimeoutSeconds">
              <a-input-number
                v-model:value="form.idleTimeoutSeconds"
                :min="0"
                :disabled="!form.idleTimeoutEnabled"
                style="width: 200px"
              />
              <span style="margin-left: 8px; color: #999">秒无操作自动退出</span>
            </a-form-item>

            <a-form-item label="最大登录时长">
              <a-space>
                <a-switch v-model:checked="form.maxLoginDurationEnabled" />
                <span>{{ form.maxLoginDurationEnabled ? '开启' : '关闭' }}</span>
              </a-space>
            </a-form-item>
            <a-form-item label="最大登录时长（秒）" name="maxLoginDurationSeconds">
              <a-input-number
                v-model:value="form.maxLoginDurationSeconds"
                :min="0"
                :disabled="!form.maxLoginDurationEnabled"
                style="width: 200px"
              />
              <span style="margin-left: 8px; color: #999">登录后最长保持时间</span>
            </a-form-item>
          </a-form>
        </a-collapse-panel>

        <a-collapse-panel key="password" header="密码规则设置">
          <a-form layout="vertical" :model="form" :rules="rules" ref="formRef">
            <a-form-item label="密码最小长度" name="passwordMinLength">
              <a-input-number
                v-model:value="form.passwordMinLength"
                :min="1"
                style="width: 200px"
              />
              <span style="margin-left: 8px; color: #999">位</span>
            </a-form-item>

            <a-form-item label="密码最大长度" name="passwordMaxLength">
              <a-input-number
                v-model:value="form.passwordMaxLength"
                :min="1"
                style="width: 200px"
              />
              <span style="margin-left: 8px; color: #999">位</span>
            </a-form-item>

            <a-form-item label="密码必须包含大写字母">
              <a-space>
                <a-switch v-model:checked="form.passwordRequireUpper" />
                <span>{{ form.passwordRequireUpper ? '需要' : '不需要' }}</span>
              </a-space>
            </a-form-item>

            <a-form-item label="密码必须包含小写字母">
              <a-space>
                <a-switch v-model:checked="form.passwordRequireLower" />
                <span>{{ form.passwordRequireLower ? '需要' : '不需要' }}</span>
              </a-space>
            </a-form-item>

            <a-form-item label="密码必须包含数字">
              <a-space>
                <a-switch v-model:checked="form.passwordRequireDigit" />
                <span>{{ form.passwordRequireDigit ? '需要' : '不需要' }}</span>
              </a-space>
            </a-form-item>

            <a-form-item label="密码必须包含特殊字符">
              <a-space>
                <a-switch v-model:checked="form.passwordRequireSpecial" />
                <span>{{ form.passwordRequireSpecial ? '需要' : '不需要' }}</span>
              </a-space>
            </a-form-item>
          </a-form>
        </a-collapse-panel>
      </a-collapse>

      <div style="margin-top: 16px; text-align: right">
        <a-button type="primary" @click="handleSubmit">保存配置</a-button>
      </div>
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { useConfigStore } from '../../stores/config.js'

const configStore = useConfigStore()

const activeKey = ref(['timeout', 'password'])
const formRef = ref(null)
const form = reactive({
  idleTimeoutEnabled: true,
  idleTimeoutSeconds: 900,
  maxLoginDurationEnabled: true,
  maxLoginDurationSeconds: 86400,
  passwordMinLength: 6,
  passwordMaxLength: 32,
  passwordRequireUpper: false,
  passwordRequireLower: false,
  passwordRequireDigit: false,
  passwordRequireSpecial: false
})

const rules = {
  idleTimeoutSeconds: [{ type: 'number', min: 0, message: '必须为非负整数' }],
  maxLoginDurationSeconds: [{ type: 'number', min: 0, message: '必须为非负整数' }],
  passwordMinLength: [{ required: true, message: '请输入密码最小长度' }, { type: 'number', min: 1, message: '至少为1' }],
  passwordMaxLength: [{ required: true, message: '请输入密码最大长度' }, { type: 'number', min: 1, message: '至少为1' }]
}

onMounted(() => {
  form.idleTimeoutEnabled = configStore.idleTimeoutEnabled
  form.idleTimeoutSeconds = configStore.idleTimeoutSeconds
  form.maxLoginDurationEnabled = configStore.maxLoginDurationEnabled
  form.maxLoginDurationSeconds = configStore.maxLoginDurationSeconds
  form.passwordMinLength = configStore.passwordMinLength
  form.passwordMaxLength = configStore.passwordMaxLength
  form.passwordRequireUpper = configStore.passwordRequireUpper
  form.passwordRequireLower = configStore.passwordRequireLower
  form.passwordRequireDigit = configStore.passwordRequireDigit
  form.passwordRequireSpecial = configStore.passwordRequireSpecial
})

const handleSubmit = () => {
  formRef.value?.validate().then(() => {
    if (form.idleTimeoutEnabled && form.maxLoginDurationEnabled && form.idleTimeoutSeconds > form.maxLoginDurationSeconds) {
      message.warning('空闲超时时间不能大于最大登录时长')
      return
    }
    configStore.updateConfig({
      idleTimeoutEnabled: form.idleTimeoutEnabled,
      idleTimeoutSeconds: form.idleTimeoutSeconds,
      maxLoginDurationEnabled: form.maxLoginDurationEnabled,
      maxLoginDurationSeconds: form.maxLoginDurationSeconds,
      passwordMinLength: form.passwordMinLength,
      passwordMaxLength: form.passwordMaxLength,
      passwordRequireUpper: form.passwordRequireUpper,
      passwordRequireLower: form.passwordRequireLower,
      passwordRequireDigit: form.passwordRequireDigit,
      passwordRequireSpecial: form.passwordRequireSpecial
    })
    message.success('配置已保存')
  })
}
</script>