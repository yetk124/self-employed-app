import { createContext, useContext, useSyncExternalStore } from 'react'

/** 장면이 화면에 보여 모션을 재생하는 중인지 */
export const PlayContext = createContext(false)
export const useIsPlaying = () => useContext(PlayContext)

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const STORAGE_KEY = 'domain.motion'
const listeners = new Set<() => void>()
let isPaused = readPaused()

function readPaused() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'off'
  } catch {
    return false
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const isMotionPaused = () => isPaused
export const useIsMotionPaused = () => useSyncExternalStore(subscribe, isMotionPaused)

export function setMotionPaused(next: boolean) {
  isPaused = next
  try {
    localStorage.setItem(STORAGE_KEY, next ? 'off' : 'on')
  } catch {
    // 저장소를 쓸 수 없으면 이번 방문에만 적용한다
  }
  listeners.forEach((listener) => listener())
}
