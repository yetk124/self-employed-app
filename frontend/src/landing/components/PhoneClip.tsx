import { useEffect, useRef } from 'react'
import { prefersReducedMotion, useIsMotionPaused } from './motion'
import PhoneFrame from './PhoneFrame'

interface Props {
  /** /img/landing 에 있는 녹화 파일 이름. 같은 이름의 .webp 가 첫 장면이다. */
  name: string
  label: string
}

const VISIBLE_RATIO = 0.3

/** 앱을 쓰는 모습을 녹화한 소리 없는 반복 영상. 화면에 보이는 동안만 재생한다. */
export default function PhoneClip({ name, label }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const isPaused = useIsMotionPaused()

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (isPaused || prefersReducedMotion()) {
      video.pause()
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        // 절전 모드에서는 자동 재생이 거절되고 첫 장면만 보인다
        if (entry.isIntersecting) video.play().catch(() => {})
        else video.pause()
      },
      { threshold: VISIBLE_RATIO },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [isPaused])

  return (
    <PhoneFrame>
      <video
        ref={videoRef}
        src={`/img/landing/${name}.mp4`}
        poster={`/img/landing/${name}.webp`}
        width={640}
        height={1386}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={label}
      />
    </PhoneFrame>
  )
}
