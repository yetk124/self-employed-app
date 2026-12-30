import { useEffect, useState } from 'react'

const STORAGE_KEY = 'domain.motion'

function readPaused() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'off'
  } catch {
    return false
  }
}

/** 자동으로 재생되는 모션을 멈추는 버튼. 모든 애니메이션은 html.paused 로 멈춘다. */
export default function MotionToggle() {
  const [isPaused, setIsPaused] = useState(readPaused)

  useEffect(() => {
    document.documentElement.classList.toggle('paused', isPaused)
    try {
      localStorage.setItem(STORAGE_KEY, isPaused ? 'off' : 'on')
    } catch {
      // 저장소를 쓸 수 없으면 이번 방문에만 적용한다
    }
  }, [isPaused])

  return (
    <button className="motion-btn" type="button" aria-pressed={isPaused} onClick={() => setIsPaused(!isPaused)}>
      {isPaused ? '움직임 다시 보기' : '움직임 멈추기'}
    </button>
  )
}
