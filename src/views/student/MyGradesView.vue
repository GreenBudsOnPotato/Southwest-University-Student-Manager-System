<template>
  <div v-if="studentInfo">
    <a-row :gutter="16">
      <a-col :xs="24" :md="8">
        <a-card>
          <a-statistic title="总分" :value="studentInfo.total" suffix="/ 500" />
        </a-card>
      </a-col>
      <a-col :xs="24" :md="8">
        <a-card style="margin-top: 0">
          <a-statistic title="年级/专业总排名" :value="totalRankAll" :suffix="`/ ${allScope.length}`" />
        </a-card>
      </a-col>
      <a-col :xs="24" :md="8">
        <a-card style="margin-top: 0">
          <a-statistic title="班级内排名" :value="totalRankClass" :suffix="`/ ${classScope.length}`" />
        </a-card>
      </a-col>
    </a-row>

    <a-card title="各科成绩与排名" style="margin-top: 16px">
      <a-table :columns="columns" :data-source="subjectRows" :pagination="false" row-key="key" bordered>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'score'">
            <a-tag :color="record.score >= 60 ? 'blue' : 'red'">{{ record.score }}</a-tag>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="record.score >= 60 ? 'green' : 'red'">
              {{ record.score >= 60 ? '及格' : '不及格' }}
            </a-tag>
          </template>
        </template>
      </a-table>
    </a-card>

    <a-card title="基本信息" style="margin-top: 16px">
      <a-descriptions :column="2" bordered size="small">
        <a-descriptions-item label="姓名">{{ studentInfo.name }}</a-descriptions-item>
        <a-descriptions-item label="学号">{{ studentInfo.id }}</a-descriptions-item>
        <a-descriptions-item label="学院">{{ studentInfo.college }}</a-descriptions-item>
        <a-descriptions-item label="专业">{{ studentInfo.major }}</a-descriptions-item>
        <a-descriptions-item label="年级">{{ studentInfo.grade }}</a-descriptions-item>
        <a-descriptions-item label="班级">{{ studentInfo.class }}</a-descriptions-item>
      </a-descriptions>
    </a-card>
  </div>

  <a-empty v-else description="未找到关联的学生成绩记录，请联系管理员核实账号绑定" />
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../../stores/auth.js'
import { useStudentStore } from '../../stores/students.js'
import { useSubjectStore } from '../../stores/subjects.js'
import { rankByField, computeStudentRanks } from '../../utils/ranking.js'

const auth = useAuthStore()
const studentStore = useStudentStore()
const subjectStore = useSubjectStore()

const studentInfo = computed(() =>
  auth.currentUser?.studentId ? studentStore.getById(auth.currentUser.studentId) : null
)

const allScope = computed(() => studentStore.students)
const classScope = computed(() =>
  studentInfo.value
    ? studentStore.students.filter(
        (s) => s.grade === studentInfo.value.grade && s.class === studentInfo.value.class
      )
    : []
)

const ranksAll = computed(() =>
  computeStudentRanks(allScope.value, subjectStore.publishedKeys)
)
const ranksClass = computed(() =>
  computeStudentRanks(classScope.value, subjectStore.publishedKeys)
)

const totalRankAll = computed(() =>
  studentInfo.value ? ranksAll.value.total[studentInfo.value.id] : null
)
const totalRankClass = computed(() =>
  studentInfo.value ? ranksClass.value.total[studentInfo.value.id] : null
)

const columns = [
  { title: '科目', dataIndex: 'label', key: 'label' },
  { title: '成绩', key: 'score', width: 100 },
  { title: '状态', key: 'status', width: 100 },
  { title: '年级/专业排名', key: 'rankAll', width: 140 },
  { title: '班级内排名', key: 'rankClass', width: 120 }
]

const subjectRows = computed(() => {
  if (!studentInfo.value) return []
  return subjectStore.subjects.map((s) => {
    const score = studentInfo.value[s.key]
    const isUnpublished = !s.published || score === undefined || score === null || score === '' || score === '未公布'
    const rankAllVal = ranksAll.value[s.key]?.[studentInfo.value.id]
    const rankClassVal = ranksClass.value[s.key]?.[studentInfo.value.id]
    return {
      key: s.key,
      label: s.label,
      score: isUnpublished ? '未公布' : score,
      rankAll: isUnpublished || !rankAllVal ? '-' : `${rankAllVal} / ${allScope.value.length}`,
      rankClass: isUnpublished || !rankClassVal ? '-' : `${rankClassVal} / ${classScope.value.length}`
    }
  })
})
</script>
