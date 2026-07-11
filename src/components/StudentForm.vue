<template>
  <a-modal
    :title="title"
    :open="open"
    :confirm-loading="confirmLoading"
    ok-text="保存"
    cancel-text="取消"
    destroy-on-close
    @ok="handleOk"
    @cancel="handleCancel"
  >
    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
      <a-row :gutter="16">
        <a-col :span="12">
图5 	登录成功主界面截图（管理员-班主任/辅导员）          <a-form-item label="学号" name="id">
            <a-input
              v-model:value="form.id"
              :disabled="isEdit"
              style="width: 100%"
              placeholder="请输入学号"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="姓名" name="name">
            <a-input v-model:value="form.name" placeholder="请输入姓名" />
          </a-form-item>
        </a-col>
      </a-row>

      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="学院" name="college">
            <a-input
              v-model:value="form.college"
              style="width: 100%"
              placeholder="请输入学院"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="专业" name="major">
            <a-input
              v-model:value="form.major"
              style="width: 100%"
              placeholder="请输入专业"
            />
          </a-form-item>
        </a-col>
      </a-row>

      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="年级" name="grade">
            <a-select v-model:value="form.grade" style="width: 100%" placeholder="请选择年级">
              <a-select-option v-for="item in gradeOptions" :key="item" :value="item">{{ item }}</a-select-option>
            </a-select>
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="班级" name="class">
            <a-input
              v-model:value="form.class"
              style="width: 100%"
              placeholder="请输入班级"
            />
          </a-form-item>
        </a-col>
      </a-row>

      <div v-for="(row, rowIndex) in subjectRows" :key="rowIndex" :style="{ marginTop: '16px' }">
        <a-row :gutter="16">
          <a-col
            v-for="subject in row"
            :key="subject.key"
            :span="24 / row.length"
          >
            <a-form-item :label="subject.label" :name="subject.key">
              <a-input-number
                v-model:value="form[subject.key]"
                :min="0"
                :max="100"
                style="width: 100%"
                placeholder="0~100"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </div>
    </a-form>
  </a-modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useSubjectStore } from '../stores/subjects.js'

const subjectStore = useSubjectStore()

const gradeOptions = computed(() => {
  const options = []
  for (let year = 1916; year <= 2026; year++) {
    options.push(`${year}级`)
  }
  return options
})

const props = defineProps({
  open: {
    type: Boolean,
    default: false
  },
  editData: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:open', 'ok', 'cancel'])

const confirmLoading = ref(false)
const formRef = ref()

const defaultForm = () => {
  const base = {
    id: '',
    name: '',
    college: '计算机与信息科学学院 软件学院',
    major: '软件工程',
    grade: '2025级',
    class: ''
  }
  subjectStore.subjects.forEach((s) => {
    base[s.key] = null
  })
  return base
}

const form = ref(defaultForm())

const isEdit = computed(() => !!props.editData)
const title = computed(() => (isEdit.value ? '编辑学生信息' : '添加学生信息'))

const subjectRows = computed(() => {
  const subjects = subjectStore.subjects
  const rows = []
  for (let i = 0; i < subjects.length; i += 3) {
    rows.push(subjects.slice(i, i + 3))
  }
  return rows
})

const rules = computed(() => {
  const baseRules = {
    id: [{ required: true, message: '请输入学号' }],
    name: [{ required: true, message: '请输入姓名' }],
    college: [{ required: true, message: '请输入学院' }],
    major: [{ required: true, message: '请输入专业' }],
    grade: [{ required: true, message: '请选择年级' }],
    class: [{ required: true, message: '请输入班级' }]
  }
  subjectStore.subjects.forEach((s) => {
    baseRules[s.key] = [{ required: true, type: 'number', message: `请输入${s.label}成绩` }]
  })
  return baseRules
})

watch(
  () => props.editData,
  (val) => {
    if (val) {
      const data = { ...val }
      subjectStore.subjects.forEach((s) => {
        if (data[s.key] === undefined) {
          data[s.key] = null
        }
      })
      form.value = data
    } else {
      form.value = defaultForm()
    }
    formRef.value?.clearValidate()
  },
  { immediate: true }
)

const handleOk = () => {
  formRef.value
    .validate()
    .then(() => {
      confirmLoading.value = true
      setTimeout(() => {
        const total = subjectStore.publishedKeys.reduce((sum, key) => {
          const val = form.value[key]
          if (val === null || val === undefined || val === '') return sum
          return sum + (Number(val) || 0)
        }, 0)
        const data = { ...form.value, total }
        confirmLoading.value = false
        emit('ok', data)
      }, 400)
    })
    .catch(() => {
    })
}

const handleCancel = () => {
  emit('update:open', false)
  emit('cancel')
}
</script>