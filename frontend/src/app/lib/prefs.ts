/**
 * 이 기기에서만 쓰는 화면 설정 (서버와 동기화하지 않아요).
 * - costWarn: 원가율 경고 기준 % (기본 40)
 * - warnAlert: 원가율 경고를 알림에 띄울지 (기본 켬)
 */
import { useSyncExternalStore } from 'react'

export interface Prefs {
  costWarn: number
  warnAlert: boolean
}
const KEY = 'domain.prefs'
const DEF: Prefs = { costWarn: 40, warnAlert: true }

function load(): Prefs {
  try {
    return { ...DEF, ...(JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Prefs>) }
  } catch {
    return { ...DEF }
  }
}
let P = load()
const ls = new Set<() => void>()

export const prefs = {
  get: () => P,
  set(p: Partial<Prefs>) {
    P = { ...P, ...p }
    try {
      localStorage.setItem(KEY, JSON.stringify(P))
    } catch {
      /* 무시 */
    }
    ls.forEach((l) => l())
  },
  subscribe(l: () => void) {
    ls.add(l)
    return () => {
      ls.delete(l)
    }
  },
}
export const usePrefs = () => useSyncExternalStore(prefs.subscribe, prefs.get)
/** 원가율 경고 기준 (0~1) */
export const warnRate = () => prefs.get().costWarn / 100
