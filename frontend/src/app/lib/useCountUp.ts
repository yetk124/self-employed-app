import { useEffect, useRef, useState } from 'react'

/** 숫자가 0에서 목표값까지 부드럽게 올라가요 (움직임 줄이기 설정이면 바로 표시) */
export function useCountUp(to: number, ms = 700) {
  const [v, setV] = useState(to)
  const from = useRef(0)
  useEffect(() => {
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    const a = from.current,
      dur = reduce ? 0 : ms,
      t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = dur ? Math.min(1, (t - t0) / dur) : 1,
        e = 1 - Math.pow(1 - p, 3)
      setV(Math.round(a + (to - a) * e))
      if (p < 1) raf = requestAnimationFrame(tick)
      else from.current = to
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, ms])
  return v
}
