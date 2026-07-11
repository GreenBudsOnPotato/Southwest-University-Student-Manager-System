<template>
  <a-row :gutter="[16, 16]">
    <a-col :xs="24" :sm="12" :md="6">
      <a-card>
        <a-statistic title="学生总数" :value="total" suffix="人">
          <template #prefix>
            <team-outlined style="color: #1677ff" />
          </template>
        </a-statistic>
      </a-card>
    </a-col>

    <a-col :xs="24" :sm="12" :md="6">
      <a-card>
        <a-statistic
          title="平均总分"
          :value="avgTotal"
          :precision="1"
        >
          <template #prefix>
            <trophy-outlined style="color: #faad14" />
          </template>
        </a-statistic>
      </a-card>
    </a-col>

    <a-col :xs="24" :sm="12" :md="6">
      <a-card>
        <a-statistic
          title="及格率（总分≥300）"
          :value="passRate"
          :precision="1"
          suffix="%"
        >
          <template #prefix>
            <check-circle-outlined style="color: #52c41a" />
          </template>
        </a-statistic>
        <a-progress
          :percent="Number(passRate.toFixed(1))"
          :show-info="false"
          size="small"
          status="active"
        />
      </a-card>
    </a-col>

    <a-col :xs="24" :sm="12" :md="6">
      <a-card>
        <a-statistic
          title="优秀率（总分≥450）"
          :value="excellentRate"
          :precision="1"
          suffix="%"
        >
          <template #prefix>
            <star-outlined style="color: #eb2f96" />
          </template>
        </a-statistic>
        <a-progress
          :percent="Number(excellentRate.toFixed(1))"
          :show-info="false"
          size="small"
          stroke-color="#eb2f96"
        />
      </a-card>
    </a-col>
  </a-row>
</template>

<script setup>
import { computed } from 'vue'
import {
  TeamOutlined,
  TrophyOutlined,
  CheckCircleOutlined,
  StarOutlined
} from '@ant-design/icons-vue'

const props = defineProps({
  students: {
    type: Array,
    default: () => []
  }
})

const total = computed(() => props.students.length)

const avgTotal = computed(() => {
  if (!total.value) return 0
  const sum = props.students.reduce((acc, cur) => acc + Number(cur.total || 0), 0)
  return sum / total.value
})

const passRate = computed(() => {
  if (!total.value) return 0
  const passCount = props.students.filter((item) => item.total >= 300).length
  return (passCount / total.value) * 100
})

const excellentRate = computed(() => {
  if (!total.value) return 0
  const excellentCount = props.students.filter((item) => item.total >= 450).length
  return (excellentCount / total.value) * 100
})
</script>