<template>
  <a-card title="班级管理">
    <template #extra>
      <a-button type="primary" @click="handleAdd">
        <template #icon><plus-outlined /></template>
        添加班级
      </a-button>
    </template>

    <a-table :columns="columns" :data-source="classStore.classes" row-key="id" bordered :pagination="pagination" @pagination-change="handlePaginationChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'studentCount'">
          <a-tag>{{ classStore.studentCount(record.id) }} 人</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleEdit(record)">
              <template #icon><edit-outlined /></template>
              编辑
            </a-button>
            <a-popconfirm
              title="确定要删除该班级吗？（仅当班级内无学生时可删除）"
              ok-text="确定"
              cancel-text="取消"
              @confirm="handleDelete(record)"
            >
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
      :title="isEdit ? '编辑班级' : '添加班级'"
      :open="formVisible"
      ok-text="保存"
      cancel-text="取消"
      @ok="handleSave"
      @cancel="formVisible = false"
    >
      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
        <a-form-item label="年级" name="grade">
          <a-input v-model:value="form.grade" :disabled="isEdit" placeholder="例如：2025级" />
        </a-form-item>
        <a-form-item label="班级名称" name="className">
          <a-input v-model:value="form.className" :disabled="isEdit" placeholder="例如：软件工程1班" />
        </a-form-item>
        <a-form-item label="学院" name="college">
          <a-input v-model:value="form.college" placeholder="学院" />
        </a-form-item>
        <a-form-item label="专业" name="major">
          <a-input v-model:value="form.major" placeholder="专业" />
        </a-form-item>
      </a-form>
    </a-modal>
  </a-card>
</template>

<script setup>
import { ref, computed } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons-vue'
import { useClassStore } from '../../stores/classes.js'
import { checkAuthTimeout } from '../../utils/authCheck.js'

const classStore = useClassStore()

const pagination = ref({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50']
})

const columns = [
  { title: '年级', dataIndex: 'grade', key: 'grade', width: 120 },
  { title: '班级名称', dataIndex: 'className', key: 'className', width: 160 },
  { title: '学院', dataIndex: 'college', key: 'college' },
  { title: '专业', dataIndex: 'major', key: 'major', width: 140 },
  { title: '学生人数', key: 'studentCount', width: 100 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' }
]

const formVisible = ref(false)
const formRef = ref()
const isEdit = ref(false)
const editingId = ref(null)

const defaultForm = () => ({
  grade: '',
  className: '',
  college: '计算机与信息科学学院 软件学院',
  major: '软件工程'
})
const form = ref(defaultForm())

const rules = {
  grade: [{ required: true, message: '请输入年级' }],
  className: [{ required: true, message: '请输入班级名称' }],
  college: [{ required: true, message: '请输入学院' }],
  major: [{ required: true, message: '请输入专业' }]
}

const handleAdd = () => {
  isEdit.value = false
  editingId.value = null
  form.value = defaultForm()
  formVisible.value = true
}

const handleEdit = (record) => {
  isEdit.value = true
  editingId.value = record.id
  form.value = { ...record }
  formVisible.value = true
}

const handleSave = () => {
  if (!checkAuthTimeout()) return
  formRef.value.validate().then(() => {
    if (isEdit.value) {
      classStore.update(editingId.value, {
        college: form.value.college,
        major: form.value.major
      })
      message.success('保存成功')
    } else {
      const result = classStore.add(form.value)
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
  if (classStore.studentCount(record.id) > 0) {
    message.error('该班级仍有学生，无法删除，请先转移或删除相关学生')
    return
  }
  classStore.remove(record.id)
  message.success('删除成功')
}

const handlePaginationChange = (paginationData) => {
  pagination.value = paginationData
}
</script>
