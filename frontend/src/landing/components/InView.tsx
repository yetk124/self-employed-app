import { useEffect, useRef, useState, type HTMLAttributes } from 'react'
import { PlayContext } from './motion'

interface Props extends HTMLAttributes<HTMLDivElement> {
  /** 화면 밖으로 나가면 멈추고 다시 들어오면 처음부터 재생한다. */
  loop?: boolean
}

const VISIBLE_RATIO = 0.35

/** 일정 비율 이상 보이면 play 클래스를 붙여 모션을 시작하는 상자 */
export default function InView({ loop, className, children, ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsPlaying(true)
          if (!loop) observer.disconnect()
        } else if (loop) {
          setIsPlaying(false)
        }
      },
      { threshold: VISIBLE_RATIO },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [loop])

  return (
    <div ref={ref} className={isPlaying ? `${className} play` : className} {...rest}>
      <PlayContext.Provider value={isPlaying}>{children}</PlayContext.Provider>
    </div>
  )
}
