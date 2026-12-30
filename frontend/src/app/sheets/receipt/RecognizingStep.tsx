import { useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import { classNames } from '../../lib/classNames'
import './recognizing.css'

const STAGES = ['사진 준비', '글자 읽기', '품목 정리', '식자재 찾기']

/** 서버가 진행 단계를 알려 주지 않아, 사진을 올린 뒤 이 시간(ms)이 지나면 다음 단계로 넘긴다. */
const STAGE_DELAYS = [
  { stage: 2, delay: 2500 },
  { stage: 3, delay: 6000 },
]

export default function RecognizingStep({ image, message }: { image: string; message: string }) {
  const [currentStage, setCurrentStage] = useState(image ? 1 : 0)

  useEffect(() => {
    if (!image) return
    const timers = STAGE_DELAYS.map(({ stage, delay }) => setTimeout(() => setCurrentStage(stage), delay))
    return () => timers.forEach(clearTimeout)
  }, [image])

  return (
    <div className="rcg">
      <div className={classNames('rcg-img', !image && 'empty')}>
        {image ? <img src={image} alt="영수증 미리보기" /> : <Icon name="receipt" />}
        <div className="rcg-scan" />
      </div>
      <p className="rcg-msg">{message}</p>
      <ol className="rcg-steps">
        {STAGES.map((label, stage) => {
          const isDone = stage < currentStage
          return (
            <li key={label} className={classNames(isDone && 'ok', stage === currentStage && 'on')}>
              <span className="dot">{isDone && '✓'}</span>
              {label}
            </li>
          )
        })}
      </ol>
      <p className="rcg-tip">손글씨나 구겨진 영수증은 조금 더 걸릴 수 있어요</p>
    </div>
  )
}
