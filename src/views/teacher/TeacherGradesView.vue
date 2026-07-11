<template>
  <div>
    <a-card title="我的教学班级与学科">
      <a-row :gutter="16">
        <a-col :xs="24" :md="12">
          <a-descriptions :column="1" bordered size="small">
            <a-descriptions-item label="教学班级">
              <a-space wrap>
                <a-tag v-for="c in boundClassLabels" :key="c">{{ c }}</a-tag>
                <span v-if="!boundClassLabels.length" style="color: #999">尚未绑定，请联系管理员</span>
              </a-space>
            </a-descriptions-item>
            <a-descriptions-item label="教学学科">
              <a-space wrap>
                <a-tag v-for="s in boundSubjectLabels" :key="s" color="blue">{{ s }}</a-tag>
                <span v-if="!boundSubjectLabels.length" style="color: #999">尚未绑定，请联系管理员</span>
              </a-space>
            </a-descriptions-item>
          </a-descriptions>
        </a-col>
      </a-row>
      <a-alert type="info" show-icon style="margin-top: 16px" message="教学班级与学科由管理员统一管理，如需修改请联系管理员" />
    </a-card>

    <a-card title="所授学生成绩" style="margin-top: 16px">
      <template v-if="!boundSubjects.length || !boundClasses.length">
        <a-empty description="请先在上方绑定教学班级与学科" />
      </template>
      <template v-else>
        <a-row :gutter="[16, 16]" style="margin-bottom: 16px">
          <a-col :xs="24" :sm="12" :md="8">
            <a-input-search v-model:value="searchText" placeholder="请输入学号或姓名搜索" allow-clear />
          </a-col>
        </a-row>

        <a-table :columns="columns" :data-source="filteredRows" :pagination="pagination" row-key="id" bordered :scroll="{ x: 1100 }" @change="handleTableChange">
          <template #bodyCell="{ column, record }">
            <template v-if="boundSubjectKeys.includes(column.key)">
              <a-tag :color="record[column.key] >= 60 ? 'blue' : 'red'">{{ record[column.key] }}</a-tag>
            </template>
            <template v-else-if="column.key === 'total'">
              <a-typography-text strong>{{ record.total }}</a-typography-text>
            </template>
            <template v-else-if="column.key === 'totalRank'">
              {{ ranksAll.total[record.id] }} / {{ students.length }}
            </template>
            <template v-else-if="column.key === 'action'">
              <a-space>
                <a-button type="link" size="small" @click="openEdit(record)">
                  <template #icon><edit-outlined /></template>
                  修改成绩
                </a-button>
                <a-popconfirm
                  title="确定要清空该生所授学科的成绩吗？"
                  ok-text="确定"
                  cancel-text="取消"
                  @confirm="handleClear(record)"
                >
                  <a-button type="link" danger size="small">
                    <template #icon><delete-outlined /></template>
                    清空成绩
                  </a-button>
                </a-popconfirm>
              </a-space>
            </template>
          </template>
        </a-table>
      </template>
    </a-card>

    <a-modal
      title="修改学生成绩"
      :open="editVisible"
      ok-text="保存"
      cancel-text="取消"
      @ok="handleEditSave"
      @cancel="editVisible = false"
    >
      <a-descriptions :column="1" size="small" style="margin-bottom: 16px">
        <a-descriptions-item label="学号">{{ editRecord?.id }}</a-descriptions-item>
        <a-descriptions-item label="姓名">{{ editRecord?.name }}</a-descriptions-item>
      </a-descriptions>
      <a-form layout="vertical">
        <a-form-item v-for="key in boundSubjectKeys" :key="key" :label="getSubjectLabel(key)">
          <a-input-number v-model:value="editScores[key]" :min="0" :max="100" style="width: 100%" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { message } from 'ant-design-vue'
import { EditOutlined, DeleteOutlined } from '@ant-design/icons-vue'
import { useAuthStore } from '../../stores/auth.js'
import { useUserStore } from '../../stores/users.js'
import { useStudentStore } from '../../stores/students.js'
import { useClassStore } from '../../stores/classes.js'
import { useMessageStore } from '../../stores/messages.js'
import { useSubjectStore } from '../../stores/subjects.js'
import { computeStudentRanks } from '../../utils/ranking.js'
import { checkAuthTimeout } from '../../utils/authCheck.js'
import { classKey } from '../../utils/mockData.js'

const auth = useAuthStore()
const userStore = useUserStore()
const studentStore = useStudentStore()
const classStore = useClassStore()
const messageStore = useMessageStore()
const subjectStore = useSubjectStore()

const students = computed(() => studentStore.students)

/* ---- 绑定教学班级/学科 ---- */
const boundClasses = computed(() => auth.currentUser?.boundClasses || [])
const boundSubjects = computed(() => auth.currentUser?.boundSubjects || [])
const boundSubjectKeys = computed(() => boundSubjects.value)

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

const getSubjectLabel = (key) => subjectStore.getSubjectLabel(key)

/* ---- 学生成绩列表（限定在绑定班级内） ---- */
const searchText = ref('')

const scopedStudents = computed(() =>
  students.value.filter((s) => boundClasses.value.includes(classKey(s.grade, s.class)))
)

const filteredRows = computed(() => {
  if (!searchText.value) return scopedStudents.value
  const text = searchText.value.trim().toLowerCase()
  return scopedStudents.value.filter(
    (s) => String(s.id).includes(text) || s.name.toLowerCase().includes(text)
  )
})

const ranksAll = computed(() => computeStudentRanks(students.value, subjectStore.publishedKeys))

const pagination = ref({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: (t) => `共 ${t} 条记录`
})
const handleTableChange = (paginationInfo) => {
  pagination.value = { ...pagination.value, current: paginationInfo.current, pageSize: paginationInfo.pageSize }
}

const columns = computed(() => [
  { title: '学号', dataIndex: 'id', key: 'id', width: 160, fixed: 'left' },
  { title: '姓名', dataIndex: 'name', key: 'name', width: 100 },
  { title: '班级', key: 'class', width: 120, customRender: ({ record }) => `${record.grade}${record.class}` },
  ...boundSubjectKeys.value.map((key) => ({
    title: subjectStore.getSubjectLabel(key),
    key,
    width: 140,
    sorter: (a, b) => (Number(a[key]) || 0) - (Number(b[key]) || 0)
  })),
  { title: '总分', key: 'total', width: 100, sorter: (a, b) => a.total - b.total },
  { title: '总分排名', key: 'totalRank', width: 110 },
  { title: '操作', key: 'action', width: 180, fixed: 'right' }
])

/* ---- 修改成绩弹窗 ---- */
const editVisible = ref(false)
const editRecord = ref(null)
const editScores = reactive({})

const openEdit = (record) => {
  editRecord.value = record
  boundSubjectKeys.value.forEach((key) => {
    editScores[key] = record[key]
  })
  editVisible.value = true
}

const handleEditSave = () => {
  if (!checkAuthTimeout()) return
  const patch = {}
  boundSubjectKeys.value.forEach((key) => {
    patch[key] = editScores[key]
  })
  studentStore.updateScores(editRecord.value.id, patch)
  editVisible.value = false
  message.success('成绩已更新')

  const studentUser = userStore.users.find((u) => u.role === 'student' && u.studentId === editRecord.value.id)
  if (studentUser) {
    const scoreChanges = boundSubjectKeys.value.map((key) => `${subjectStore.getSubjectLabel(key)}: ${editScores[key]}`).join('、')
    messageStore.sendMessage({
      senderId: auth.currentUser.id,
      senderName: auth.currentUser.name || auth.currentUser.username,
      senderRole: auth.role,
      recipientIds: [studentUser.id],
      title: '成绩已更新',
      content: `您的成绩已被任课教师更新，学号：${editRecord.value.id}，姓名：${editRecord.value.name}。更新的成绩：${scoreChanges}。`,
      type: 'info'
    })
  }
}

const handleClear = (record) => {
  if (!checkAuthTimeout()) return
  const patch = {}
  boundSubjectKeys.value.forEach((key) => {
    patch[key] = 0
  })
  studentStore.updateScores(record.id, patch)
  message.success('已清空所授学科成绩')

  const studentUser = userStore.users.find((u) => u.role === 'student' && u.studentId === record.id)
  if (studentUser) {
    const subjectNames = boundSubjectKeys.value.map((key) => subjectStore.getSubjectLabel(key)).join('、')
    messageStore.sendMessage({
      senderId: auth.currentUser.id,
      senderName: auth.currentUser.name || auth.currentUser.username,
      senderRole: auth.role,
      recipientIds: [studentUser.id],
      title: '成绩已清空',
      content: `您的成绩已被任课教师清空，学号：${record.id}，姓名：${record.name}。清空的学科：${subjectNames}。`,
      type: 'warning'
    })
  }
}
</script>
