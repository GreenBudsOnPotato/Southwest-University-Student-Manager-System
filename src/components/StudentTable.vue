<template>
  <div>
    <a-row :gutter="[16, 16]" style="margin-bottom: 16px">
      <a-col :xs="24" :sm="12" :md="6">
        <a-input-search
          v-model:value="searchText"
          placeholder="请输入学号或姓名搜索"
          allow-clear
        />
      </a-col>
      <a-col :xs="24" :sm="12" :md="5">
        <a-select
          v-model:value="collegeFilter"
          placeholder="请选择学院"
          allow-clear
          style="width: 100%"
        >
          <a-select-option v-for="item in collegeOptions" :key="item" :value="item">{{ item }}</a-select-option>
        </a-select>
      </a-col>
      <a-col :xs="24" :sm="12" :md="4">
        <a-select
          v-model:value="majorFilter"
          placeholder="请选择专业"
          allow-clear
          style="width: 100%"
        >
          <a-select-option v-for="item in majorOptions" :key="item" :value="item">{{ item }}</a-select-option>
        </a-select>
      </a-col>
      <a-col :xs="24" :sm="12" :md="4">
        <a-select
          v-model:value="gradeFilter"
          placeholder="请选择年级"
          allow-clear
          style="width: 100%"
        >
          <a-select-option v-for="item in gradeOptions" :key="item" :value="item">{{ item }}</a-select-option>
        </a-select>
      </a-col>
      <a-col :xs="24" :sm="12" :md="4">
        <a-select
          v-model:value="classFilter"
          placeholder="请选择班级"
          allow-clear
          style="width: 100%"
        >
          <a-select-option v-for="item in classOptions" :key="item" :value="item">{{ item }}</a-select-option>
        </a-select>
      </a-col>
      <a-col :xs="24" :sm="24" :md="4">
        <a-button block @click="handleReset">
          <template #icon><reload-outlined /></template>
          重置筛选
        </a-button>
      </a-col>
    </a-row>

    <a-table
      :columns="columns"
      :data-source="filteredDataSource"
      :pagination="pagination"
      :scroll="{ x: 1400 }"
      row-key="id"
      bordered
      :get-popup-container="trigger => trigger.parentNode"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'total'">
          <a-typography-text strong>{{ record.total }}</a-typography-text>
        </template>

        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button type="link" size="small" @click="$emit('edit', record)">
              <template #icon><edit-outlined /></template>
              编辑
            </a-button>
            <a-popconfirm
              title="确定要删除该学生吗？"
              ok-text="确定"
              cancel-text="取消"
              @confirm="$emit('delete', record.id)"
            >
              <a-button type="link" danger size="small">
                <template #icon><delete-outlined /></template>
                删除
              </a-button>
            </a-popconfirm>
          </a-space>
        </template>

        <template v-else-if="subjectStore.subjectKeys.includes(column.key)">
          <template v-if="record[column.key] === null || record[column.key] === undefined || record[column.key] === ''">
            <a-tag color="default">未公布</a-tag>
          </template>
          <template v-else>
            <a-tag :color="Number(record[column.key]) >= 60 ? 'blue' : 'red'">
              {{ record[column.key] }}
            </a-tag>
          </template>
        </template>
      </template>

      <template #emptyText>
        <a-empty description="暂无学生数据" />
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { EditOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import { useSubjectStore } from '../stores/subjects.js'

const props = defineProps({
  dataSource: {
    type: Array,
    default: () => []
  }
})

defineEmits(['edit', 'delete'])

const subjectStore = useSubjectStore()

const searchText = ref('')
const collegeFilter = ref(undefined)
const majorFilter = ref(undefined)
const gradeFilter = ref(undefined)
const classFilter = ref(undefined)

const pagination = ref({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (total) => `共 ${total} 条记录`,
  showQuickJumper: true
})

const collegeOptions = computed(() => {
  return [...new Set(props.dataSource.map(s => s.college))]
})

const majorOptions = computed(() => {
  return [...new Set(props.dataSource.map(s => s.major))]
})

const gradeOptions = computed(() => {
  return [...new Set(props.dataSource.map(s => s.grade))].sort()
})

const classOptions = computed(() => {
  return [...new Set(props.dataSource.map(s => s.class))].sort()
})

const columns = computed(() => {
  const baseColumns = [
    {
      title: '学号',
      dataIndex: 'id',
      key: 'id',
      width: 160,
      fixed: 'left',
      sorter: (a, b) => a.id.localeCompare(b.id)
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 100
    },
    {
      title: '学院',
      dataIndex: 'college',
      key: 'college',
      width: 200,
      filters: collegeOptions.value.map(item => ({ text: item, value: item })),
      onFilter: (value, record) => record.college === value
    },
    {
      title: '专业',
      dataIndex: 'major',
      key: 'major',
      width: 100,
      filters: majorOptions.value.map(item => ({ text: item, value: item })),
      onFilter: (value, record) => record.major === value
    },
    {
      title: '年级',
      dataIndex: 'grade',
      key: 'grade',
      width: 80,
      filters: gradeOptions.value.map(item => ({ text: item, value: item })),
      onFilter: (value, record) => record.grade === value
    },
    {
      title: '班级',
      dataIndex: 'class',
      key: 'class',
      width: 100,
      filters: classOptions.value.map(item => ({ text: item, value: item })),
      onFilter: (value, record) => record.class === value
    }
  ]

  const subjectColumns = subjectStore.subjects.map((subject) => ({
    title: subject.label,
    dataIndex: subject.key,
    key: subject.key,
    width: Math.min(subject.label.length * 14 + 40, 200),
    sorter: (a, b) => {
      const valA = Number(a[subject.key]) || 0
      const valB = Number(b[subject.key]) || 0
      return valA - valB
    }
  }))

  const endColumns = [
    {
      title: '总分',
      key: 'total',
      width: 100,
      sorter: (a, b) => a.total - b.total
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right'
    }
  ]

  return [...baseColumns, ...subjectColumns, ...endColumns]
})

const filteredDataSource = computed(() => {
  let data = [...props.dataSource]

  if (searchText.value) {
    const text = searchText.value.trim().toLowerCase()
    data = data.filter(
      (item) =>
        String(item.id).includes(text) ||
        item.name.toLowerCase().includes(text)
    )
  }

  if (collegeFilter.value) {
    data = data.filter((item) => item.college === collegeFilter.value)
  }

  if (majorFilter.value) {
    data = data.filter((item) => item.major === majorFilter.value)
  }

  if (gradeFilter.value) {
    data = data.filter((item) => item.grade === gradeFilter.value)
  }

  if (classFilter.value) {
    data = data.filter((item) => item.class === classFilter.value)
  }

  return data
})

const handleTableChange = (paginationInfo) => {
  pagination.value = {
    ...pagination.value,
    current: paginationInfo.current,
    pageSize: paginationInfo.pageSize
  }
}

const handleReset = () => {
  searchText.value = ''
  collegeFilter.value = undefined
  majorFilter.value = undefined
  gradeFilter.value = undefined
  classFilter.value = undefined
}
</script>