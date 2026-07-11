<template>
  <a-card title="学科管理">
    <template #extra>
      <a-space>
        <a-popconfirm
          title="确定要重置为默认学科吗？"
          ok-text="确定"
          cancel-text="取消"
          @confirm="handleReset"
        >
          <a-button>
            <template #icon><redo-outlined /></template>
            重置默认
          </a-button>
        </a-popconfirm>
        <a-button type="primary" @click="handleAdd">
          <template #icon><plus-outlined /></template>
          添加学科
        </a-button>
      </a-space>
    </template>

    <a-table :columns="columns" :data-source="subjectStore.subjects" row-key="key" bordered :pagination="pagination" @pagination-change="handlePaginationChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'published'">
          <a-tag :color="record.published ? 'green' : 'orange'">{{ record.published ? '已发布' : '未发布' }}</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="handleEdit(record)">
              <template #icon><edit-outlined /></template>
              编辑
            </a-button>
            <a-button
              type="link"
              :color="record.published ? 'orange' : 'green'"
              size="small"
              @click="handleTogglePublish(record)"
            >
              {{ record.published ? '取消发布' : '发布' }}
            </a-button>
            <a-popconfirm
              title="确定要删除该学科吗？删除后将从所有学生记录中移除该学科数据"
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
      :title="isEdit ? '编辑学科' : '添加学科'"
      :open="formVisible"
      ok-text="保存"
      cancel-text="取消"
      @ok="handleSave"
      @cancel="formVisible = false"
    >
      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
        <a-form-item label="学科名称" name="label">
          <a-input v-model:value="form.label" placeholder="请输入学科名称，如：大学物理" />
        </a-form-item>
        <a-form-item label="是否发布" name="published">
          <a-switch v-model:checked="form.published" />
          <span style="margin-left: 8px">{{ form.published ? '发布后将计入总分和优秀率统计' : '未发布状态不计入统计' }}</span>
        </a-form-item>
      </a-form>
    </a-modal>
  </a-card>
</template>

<script setup>
import { ref, computed } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, EditOutlined, DeleteOutlined, RedoOutlined } from '@ant-design/icons-vue'
import { useSubjectStore } from '../../stores/subjects.js'
import { useStudentStore } from '../../stores/students.js'
import { checkAuthTimeout } from '../../utils/authCheck.js'

const subjectStore = useSubjectStore()
const studentStore = useStudentStore()

const pagination = ref({
  current: 1,
  pageSize: 20,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50']
})

const columns = [
  { title: '学科名称', dataIndex: 'label', key: 'label', width: 280 },
  { title: '字段标识', dataIndex: 'key', key: 'key', width: 200 },
  { title: '状态', key: 'published', width: 100 },
  { title: '操作', key: 'action', width: 280, fixed: 'right' }
]

const formVisible = ref(false)
const formRef = ref()
const isEdit = ref(false)
const editingKey = ref(null)

const defaultForm = () => ({
  label: '',
  published: false
})
const form = ref(defaultForm())

const rules = {
  label: [{ required: true, message: '请输入学科名称' }]
}

const handleAdd = () => {
  isEdit.value = false
  editingKey.value = null
  form.value = defaultForm()
  formVisible.value = true
}

const handleEdit = (record) => {
  isEdit.value = true
  editingKey.value = record.key
  form.value = {
    label: record.label,
    published: record.published
  }
  formVisible.value = true
}

const handleSave = () => {
  if (!checkAuthTimeout()) return
  formRef.value.validate().then(() => {
    if (isEdit.value) {
      const result = subjectStore.update(editingKey.value, {
        label: form.value.label,
        published: form.value.published
      })
      if (result.ok) {
        message.success(result.message)
        formVisible.value = false
      } else {
        message.error(result.message)
      }
    } else {
      const result = subjectStore.add(form.value.label)
      if (result.ok) {
        message.success(result.message)
        const newSubject = subjectStore.subjects.find((s) => s.label === form.value.label)
        if (newSubject) {
          studentStore.syncNewSubject(newSubject.key)
          message.info(`已为所有学生添加该学科字段，默认值为未公布`)
        }
        formVisible.value = false
      } else {
        message.error(result.message)
      }
    }
  })
}

const handleTogglePublish = (record) => {
  if (!checkAuthTimeout()) return
  const result = subjectStore.togglePublish(record.key)
  if (result.ok) {
    message.success(result.message)
  } else {
    message.error(result.message)
  }
}

const handleDelete = (record) => {
  if (!checkAuthTimeout()) return
  const result = subjectStore.remove(record.key)
  if (result.ok) {
    message.success(result.message)
  } else {
    message.error(result.message)
  }
}

const handleReset = () => {
  subjectStore.resetToDefault()
  message.success('已重置为默认学科')
}

const handlePaginationChange = (paginationData) => {
  pagination.value = paginationData
}
</script>