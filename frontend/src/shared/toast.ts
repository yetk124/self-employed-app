import { createEmitter } from './emitter'

const { emit, subscribe } = createEmitter<[message: string | null]>()
let hideTimer: ReturnType<typeof setTimeout> | undefined

/** 화면 아래에 잠깐 뜨는 알림. 컴포넌트 밖에서도 호출할 수 있다. */
export function toast(message: string, durationMs = 3200) {
  clearTimeout(hideTimer)
  emit(message)
  hideTimer = setTimeout(() => emit(null), durationMs)
}

export const onToast = subscribe
