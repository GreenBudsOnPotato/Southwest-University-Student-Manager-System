export const PASS_SCORE = 60
export const FULL_SCORE = 100

export function getSubjectLabel(key) {
  try {
    const { useSubjectStore } = require('../stores/subjects.js')
    const store = useSubjectStore()
    return store.getSubjectLabel(key)
  } catch {
    return key
  }
}