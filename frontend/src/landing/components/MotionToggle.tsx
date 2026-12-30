import { useEffect } from 'react'
import { setMotionPaused, useIsMotionPaused } from './motion'

/** 자동으로 재생되는 영상과 모션을 멈추는 버튼. CSS 애니메이션은 html.paused 로 멈춘다. */
export default function MotionToggle() {
  const isPaused = useIsMotionPaused()

  useEffect(() => {
    document.documentElement.classList.toggle('paused', isPaused)
  }, [isPaused])

  return (
    <button className="motion-btn" type="button" aria-pressed={isPaused} onClick={() => setMotionPaused(!isPaused)}>
      {isPaused ? '움직임 다시 보기' : '움직임 멈추기'}
    </button>
  )
}
