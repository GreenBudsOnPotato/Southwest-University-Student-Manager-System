// 通用 localStorage 读写封装，各 Pinia store 按各自的 key 使用
export function loadFromStorage(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key)
    if (raw !== null) {
      return JSON.parse(raw)
    }
  } catch (e) {
    console.warn(`读取本地存储 [${key}] 失败`, e)
  }
  return fallback
}

export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.warn(`保存本地存储 [${key}] 失败`, e)
  }
}

export function removeFromStorage(key) {
  try {
    localStorage.removeItem(key)
  } catch (e) {
    console.warn(`清除本地存储 [${key}] 失败`, e)
  }
}
