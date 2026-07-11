// 标准竞赛排名（并列同名次，下一名次跳过并列人数）：如 90,90,80 => 1,1,3

/**
 * 根据指定字段对学生数组计算排名，返回 { [studentId]: rank } 的映射
 */
export function rankByField(students, field) {
  const sorted = [...students].sort((a, b) => (b[field] ?? 0) - (a[field] ?? 0))
  const rankMap = {}
  let rank = 0
  let prevScore = null
  let seen = 0
  for (const s of sorted) {
    seen += 1
    const score = s[field] ?? 0
    if (score !== prevScore) {
      rank = seen
      prevScore = score
    }
    rankMap[s.id] = rank
  }
  return rankMap
}

/**
 * 一次性计算某个学生在给定学生集合中的：各科排名 + 总分排名
 * scope: 参与排名对比的学生数组（可以是全体学生，也可以是同班学生）
 */
export function computeStudentRanks(scope, subjectKeys) {
  const ranks = {}
  subjectKeys.forEach((key) => {
    ranks[key] = rankByField(scope, key)
  })
  ranks.total = rankByField(scope, 'total')
  return ranks
}
