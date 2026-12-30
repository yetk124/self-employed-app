import { useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import { classNames } from '../../lib/classNames'
import { now, WEEKDAYS } from '../../lib/date'
import { listAlerts } from '../../lib/insights'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'
import { greetingFor, mascotLinesFor, type TodayStatus } from './todayStatus'

const BUBBLE_DURATION_MS = 2200

export default function HomeHero({ status, isFirstVisit }: { status: TodayStatus; isFirstVisit: boolean }) {
  const state = useStore()
  const { go, open, openAuth } = useUi()
  const today = now()
  const alertCount = listAlerts(state).length
  const [firstLine, secondLine] = greetingFor(status, today.getHours(), isFirstVisit)

  return (
    <header className="rd-hero">
      <div className="rd-hero-top">
        <button className="rd-hero-store" onClick={() => go('/settings')} aria-label="가게 정보와 설정">
          <span>{state.settings.store || '우리 가게'}</span>
          <Icon name="chevronDown" />
        </button>
        <span className="rd-hero-r">
          {!state.user && (
            <button className="rd-hero-login" onClick={() => openAuth()}>
              로그인
            </button>
          )}
          <button
            className="rd-iconbtn"
            onClick={() => open({ kind: 'alerts' })}
            aria-label={alertCount ? `알림 ${alertCount}개` : '알림'}
          >
            <Icon name="bell" />
            {alertCount > 0 && <span className="bd" />}
          </button>
        </span>
      </div>
      <h1>
        {firstLine}
        <br />
        {secondLine}
      </h1>
      <p className="rd-hero-date">
        {today.getMonth() + 1}월 {today.getDate()}일 {WEEKDAYS[today.getDay()]}요일
      </p>
      <Mascot status={status} />
    </header>
  )
}

/** 누르면 말풍선으로 한마디씩 돌아가며 말한다. */
function Mascot({ status }: { status: TodayStatus }) {
  const [bubble, setBubble] = useState<{ text: string; index: number } | null>(null)

  useEffect(() => {
    if (!bubble) return
    const timer = setTimeout(() => setBubble(null), BUBBLE_DURATION_MS)
    return () => clearTimeout(timer)
  }, [bubble])

  const speak = () => {
    const lines = mascotLinesFor(status)
    const index = bubble ? bubble.index + 1 : 0
    setBubble({ text: lines[index % lines.length], index })
  }

  return (
    <>
      <button
        className={classNames('rd-mascot', status.isGoalReached && 'hop', bubble && 'poke')}
        // 말할 때마다 새로 그려 애니메이션을 다시 재생한다
        key={bubble?.index ?? 'idle'}
        onClick={speak}
        aria-label="강아지 한마디 듣기"
      >
        <img src={status.hasSales ? '/img/mascot-happy.webp' : '/img/mascot.webp'} width="92" height="117" alt="" />
        {status.isGoalReached && <span className="rd-spark" aria-hidden="true" />}
      </button>
      {bubble && (
        <span className="rd-bubble" role="status">
          {bubble.text}
        </span>
      )}
    </>
  )
}
