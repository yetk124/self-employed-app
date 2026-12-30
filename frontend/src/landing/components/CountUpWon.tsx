import { useEffect, useState } from 'react'
import { prefersReducedMotion, useIsPlaying } from './motion'

const DURATION_MS = 1400

const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3

/** 장면이 재생되면 0원에서 amount 까지 올라가는 금액 */
export default function CountUpWon({ amount }: { amount: number }) {
  const isPlaying = useIsPlaying()
  const [value, setValue] = useState(amount)

  useEffect(() => {
    if (!isPlaying || prefersReducedMotion()) return
    const startTime = performance.now()
    let frame = 0
    const update = (time: number) => {
      const progress = Math.min(1, Math.max(0, (time - startTime) / DURATION_MS))
      setValue(Math.round(amount * easeOutCubic(progress)))
      if (progress < 1) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [isPlaying, amount])

  return `${value.toLocaleString('ko-KR')}원`
}
