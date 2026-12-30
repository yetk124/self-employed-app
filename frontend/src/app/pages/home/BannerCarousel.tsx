import { useEffect, useRef, useState, type ReactNode, type UIEvent } from 'react'
import { formatWon } from '../../lib/format'
import { bestMenuOfWeek, weekdayTrend } from '../../lib/insights'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'

/** 다음 배너가 옆에 살짝 보이도록 배너 폭을 화면보다 줄인 만큼 (redesign.css 의 .rd-ban-row) */
const PEEK_WIDTH = 30
const SLIDE_INTERVAL_MS = 3500

export default function BannerCarousel() {
  const state = useStore()
  const { go, openTodaySales, openReceipt } = useUi()
  const [activeIndex, setActiveIndex] = useState(0)
  const best = bestMenuOfWeek(state)
  const trend = weekdayTrend(state)

  const updateActiveIndex = ({ currentTarget }: UIEvent<HTMLDivElement>) =>
    setActiveIndex(Math.round(currentTarget.scrollLeft / Math.max(1, currentTarget.clientWidth - PEEK_WIDTH)))

  const banners: ReactNode[] = [
    <button key="menu" onClick={() => (best ? go('/manage') : openTodaySales())}>
      <small>{best ? `${best.period} 효자 메뉴` : '시작하기'}</small>
      <b>
        {best ? (
          <>
            {best.menu.name}
            <br />
            남은 돈 {formatWon(best.profit)}
          </>
        ) : (
          '판매를 입력하면 알려 드려요'
        )}
      </b>
      {best?.menu.img ? (
        <img className="food" src={best.menu.img} width="76" height="76" alt="" />
      ) : (
        <img className="pet" src="/img/mascot-happy.webp" width="84" height="107" alt="" />
      )}
    </button>,
    trend && (
      <button key="weekday" className="yellow" onClick={() => go('/ledger')}>
        <small>요일별 매출</small>
        <b>
          {trend.best}요일이 제일 바빠요
          <br />
          재료를 넉넉히 챙겨요
        </b>
        <img className="pet" src="/img/mascot.webp" width="84" height="105" alt="" />
      </button>
    ),
    <button key="receipt" className="blue" onClick={openReceipt}>
      <small>손으로 안 적어도 돼요</small>
      <b>영수증만 찍으면 식자재 단가가 바뀌어요</b>
      <img className="obj" src="/icons/3d/receipt.png" width="88" height="88" alt="" />
    </button>,
  ].filter(Boolean)

  // 자동 넘김. 손대고 있는 동안은 멈춘다
  const rowRef = useRef<HTMLDivElement>(null)
  const [isHeld, setIsHeld] = useState(false)
  const count = banners.length
  useEffect(() => {
    if (isHeld || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => {
      const row = rowRef.current
      if (row) row.scrollTo({ left: ((activeIndex + 1) % count) * (row.clientWidth - PEEK_WIDTH), behavior: 'smooth' })
    }, SLIDE_INTERVAL_MS)
    return () => clearTimeout(timer)
  }, [activeIndex, count, isHeld])

  return (
    <section className="rd-ban" aria-label="우리 가게 소식">
      <div
        className="rd-ban-row"
        ref={rowRef}
        onScroll={updateActiveIndex}
        onPointerEnter={(event) => event.pointerType === 'mouse' && setIsHeld(true)}
        onPointerLeave={(event) => event.pointerType === 'mouse' && setIsHeld(false)}
        onTouchStart={() => setIsHeld(true)}
        onTouchEnd={() => setIsHeld(false)}
        onTouchCancel={() => setIsHeld(false)}
      >
        {banners}
      </div>
      <div className="rd-dots" aria-hidden="true">
        {banners.map((_, index) => (
          <i key={index} className={index === activeIndex ? 'on' : ''} />
        ))}
      </div>
    </section>
  )
}
