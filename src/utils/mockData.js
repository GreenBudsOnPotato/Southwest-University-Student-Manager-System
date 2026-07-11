function createSeededRandom(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SEED = 20240101

const FIRST_NAMES = ['张', '李', '王', '刘', '陈', '杨', '赵', '黄', '周', '吴', '徐', '孙', '马', '朱', '胡', '林', '郭', '何', '罗', '高']
const LAST_NAMES = ['伟', '强', '勇', '军', '磊', '涛', '鹏', '杰', '超', '健', '敏', '静', '丽', '芳', '燕', '红', '梅', '兰', '菊', '英']

function generateName(random) {
  const firstName = FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)]
  const lastName = LAST_NAMES[Math.floor(random() * LAST_NAMES.length)]
  const hasMiddle = random() > 0.7
  if (hasMiddle) {
    const middleName = LAST_NAMES[Math.floor(random() * LAST_NAMES.length)]
    return firstName + middleName + lastName
  }
  return firstName + lastName
}

export function generateMockStudents(count = 46) {
  const random = createSeededRandom(SEED)

  return Array.from({ length: count }, (_, i) => {
    const highMath = Math.floor(random() * 61) + 40
    const cpp = Math.floor(random() * 61) + 40
    const dataStructure = Math.floor(random() * 61) + 40
    const computerOrg = Math.floor(random() * 61) + 40
    const discreteMath = Math.floor(random() * 61) + 40
    const total = highMath + cpp + dataStructure + computerOrg + discreteMath

    const grade = '2025级'
    const classNum = Math.floor(i / 15) + 1
    const className = `软件工程${classNum}班`

    return {
      id: `2220253212620${String(i + 1).padStart(2, '0')}`,
      name: generateName(random),
      college: '计算机与信息科学学院 软件学院',
      major: '软件工程',
      grade: grade,
      class: className,
      highMath: highMath,
      cpp: cpp,
      dataStructure: dataStructure,
      computerOrg: computerOrg,
      discreteMath: discreteMath,
      total: total
    }
  })
}

export function classKey(grade, className) {
  return `${grade}__${className}`
}

export function generateMockClasses(students) {
  const map = new Map()
  students.forEach((s) => {
    const key = classKey(s.grade, s.class)
    if (!map.has(key)) {
      map.set(key, {
        id: key,
        grade: s.grade,
        className: s.class,
        college: s.college,
        major: s.major
      })
    }
  })
  return [...map.values()]
}

export function generateMockUsers(students) {
  const firstClassKey = students.length ? classKey(students[0].grade, students[0].class) : null

  return [
    {
      id: 'u-superadmin-001',
      username: 'admin',
      password: 'admin123',
      role: 'superadmin',
      name: '超级管理员',
      email: 'admin@swu.edu.cn'
    },
    {
      id: 'u-teacher-demo-001',
      username: 'teacher1',
      password: 'teacher123',
      role: 'teacher',
      name: '张老师',
      teacherId: '990000020260001',
      email: 'teacher1@swu.edu.cn',
      boundClasses: firstClassKey ? [firstClassKey] : [],
      boundSubjects: ['highMath', 'dataStructure']
    },
    {
      id: 'u-student-demo-001',
      username: 'student1',
      password: 'student123',
      role: 'student',
      name: students.length ? students[0].name : '学生',
      email: 'student1@swu.edu.cn',
      studentId: students.length ? students[0].id : null
    }
  ]
}
