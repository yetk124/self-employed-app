import { useEffect, useRef, useState } from 'react'

const easeOutCubic = (progress: number) => 1 - Math.pow(1 - progress, 3)

/** 이전 값에서 target 까지 숫자를 움직인다. 동작 줄이기 설정이면 바로 바꾼다. */
export function useCountUp(target: number, durationMs = 700) {
  const [value, setValue] = useState(target)
  const previous = useRef(0)

  useEffect(() => {
    const start = previous.current
    const startedAt = performance.now()
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : durationMs
    let frame = requestAnimationFrame(function tick(time) {
      const progress = duration ? Math.min(1, (time - startedAt) / duration) : 1
      setValue(Math.round(start + (target - start) * easeOutCubic(progress)))
      if (progress < 1) frame = requestAnimationFrame(tick)
      else previous.current = target
    })
    return () => cancelAnimationFrame(frame)
  }, [target, durationMs])

  return value
}
