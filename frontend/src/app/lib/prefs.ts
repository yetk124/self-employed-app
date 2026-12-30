/** 이 기기에만 저장하는 화면 설정 (서버와 동기화하지 않음) */
import { useSyncExternalStore } from 'react'
import { createEmitter } from '@/shared/emitter'
import { readJson, writeJson } from './storage'

export interface Prefs {
  /** 원가율 경고 기준(%) */
  costWarn: number
  /** 원가율 경고를 알림에 표시할지 */
  warnAlert: boolean
}

const STORAGE_KEY = 'domain.prefs'
export const DEFAULT_COST_WARN = 40
const DEFAULT_PREFS: Prefs = { costWarn: DEFAULT_COST_WARN, warnAlert: true }

const { emit, subscribe } = createEmitter()
let current: Prefs = { ...DEFAULT_PREFS, ...readJson<Partial<Prefs>>(STORAGE_KEY) }

export const prefs = {
  get: () => current,
  set(changes: Partial<Prefs>) {
    current = { ...current, ...changes }
    writeJson(STORAGE_KEY, current)
    emit()
  },
  subscribe,
}

export const usePrefs = () => useSyncExternalStore(prefs.subscribe, prefs.get)

/** 원가율 경고 기준 (0~1) */
export const costWarnRate = () => current.costWarn / 100
