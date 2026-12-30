import QuickIcon, { type QuickIconName } from '../../components/QuickIcon'
import { classNames } from '../../lib/classNames'
import { formatWon } from '../../lib/format'
import { useCountUp } from '../../lib/useCountUp'
import { useUi } from '../../state/ui'
import type { TodayStatus } from './todayStatus'

export default function TodayCard({ status }: { status: TodayStatus }) {
  const { go, openTodaySales, openReceipt } = useUi()
  const { revenue, goal, goalPercent, hasSales, isGoalReached } = status
  const animatedRevenue = useCountUp(revenue)
  const animatedPercent = useCountUp(goalPercent)
  const shortcuts: { icon: QuickIconName; label: string; onClick: () => void }[] = [
    { icon: 'receipt', label: '영수증 찍기', onClick: openReceipt },
    { icon: 'bowl', label: '메뉴 원가', onClick: () => go('/manage') },
    { icon: 'wallet', label: '고정비', onClick: () => go('/manage?tab=fix') },
    { icon: 'chart', label: '지표', onClick: () => go('/metrics') },
  ]

  return (
    <section className="rd-card rd-today" aria-label="오늘 매출과 목표">
      <div className="rd-sub">오늘 매출</div>
      <div className="rd-today-n">
        <b className="num">{formatWon(animatedRevenue)}</b>
        {isGoalReached ? (
          <span className="rd-done-chip">목표 달성</span>
        ) : (
          <span className="num">{animatedPercent}%</span>
        )}
      </div>
      <div className={classNames('rd-prog', isGoalReached && 'done')} style={{ marginTop: 12 }}>
        <i style={{ width: `${goalPercent}%` }} />
      </div>
      <div className="rd-today-goal num">
        <span>{revenue < goal ? `목표까지 ${formatWon(goal - revenue)}` : '목표를 채웠어요'}</span>
        <span>목표 {formatWon(goal)}</span>
      </div>
      <button className="rd-cta" style={{ marginTop: 20 }} onClick={openTodaySales}>
        {hasSales ? '오늘 판매 이어서 입력' : '오늘 판매 입력하기'}
      </button>
      <div className="rd-quick">
        {shortcuts.map(({ icon, label, onClick }) => (
          <button key={icon} onClick={onClick}>
            <span className="tile">
              <QuickIcon name={icon} />
            </span>
            {label}
          </button>
        ))}
      </div>
    </section>
  )
}
