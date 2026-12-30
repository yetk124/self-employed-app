import { useEffect, useState } from 'react'
import { prefersReducedMotion, useIsPlaying } from './motion'

const DELAY_MS = 1500
const DURATION_MS = 1300

const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3

/** 장면이 재생되면 0 에서 to 까지 올라가는 숫자 (소수 첫째 자리) */
export default function CountUp({ to }: { to: number }) {
  const isPlaying = useIsPlaying()
  const [value, setValue] = useState(to)

  useEffect(() => {
    if (!isPlaying || prefersReducedMotion()) return
    const startTime = performance.now() + DELAY_MS
    let frame = 0
    const update = (time: number) => {
      const progress = Math.min(1, Math.max(0, (time - startTime) / DURATION_MS))
      setValue(to * easeOutCubic(progress))
      if (progress < 1) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [isPlaying, to])

  return value.toFixed(1)
}
