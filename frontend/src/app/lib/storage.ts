/**
 * 브라우저 저장소 접근.
 * 시크릿 모드나 저장 공간 부족으로 예외가 나도 앱은 계속 동작해야 하므로, 읽기는 null 을 돌려주고 쓰기는 무시한다.
 */
export function readText(key: string, storage: () => Storage = () => localStorage): string | null {
  try {
    return storage().getItem(key)
  } catch {
    return null
  }
}

export function writeText(key: string, value: string, storage: () => Storage = () => localStorage) {
  try {
    storage().setItem(key, value)
  } catch {
    return
  }
}

export function readJson<T>(key: string): T | null {
  const text = readText(key)
  if (!text) return null
  try {
    return JSON.parse(text) as T
  } catch {
    return null
  }
}

export function writeJson(key: string, value: unknown) {
  writeText(key, JSON.stringify(value))
}

export function removeItem(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    return
  }
}
