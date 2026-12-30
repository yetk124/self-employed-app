import { PointChange } from '../../components/ChangeRate'
import { classNames } from '../../lib/classNames'
import type { PeriodSummary } from '../../lib/calc'
import { useUi } from '../../state/ui'
import { isFixedCostMissing, type PeriodComparison } from './comparison'

const PARTS = [
  { key: 'profit', label: '순이익', color: '#5fae84' },
  { key: 'foodCost', label: '원가 (식자재)', color: 'var(--rd-tan1)' },
  { key: 'fixedCost', label: '고정비', color: 'var(--rd-tan2)' },
  { key: 'channelFee', label: '수수료·포장비', color: 'var(--rd-tan3)' },
] as const

/** 순매출을 100으로 봤을 때 각 항목의 비율 */
type Shares = Record<(typeof PARTS)[number]['key'], number>

function calcShares(summary: PeriodSummary): Shares {
  const share = (amount: number) => (summary.net > 0 ? Math.max(0, (amount / summary.net) * 100) : 0)
  return {
    profit: share(summary.profit),
    foodCost: share(summary.foodCost),
    fixedCost: share(summary.fixedCost),
    channelFee: share(summary.channelFee),
  }
}

export default function ProfitShareCard({ comparison }: { comparison: PeriodComparison }) {
  const { label, current } = comparison
  const shares = calcShares(current)
  return (
    <section className="rd-card" aria-labelledby="mx-cost">
      <div className="rd-ch">
        <h2 className="rd-h2" id="mx-cost">
          매출 대비 순이익률
        </h2>
        <span className="rd-aside">{label} 기준</span>
      </div>
      {current.net > 0 ? (
        <>
          <div className="rd-donut">
            <DonutChart shares={shares} isLoss={current.profit < 0} />
            <div className="rd-leg">
              {PARTS.map((part) => (
                <div key={part.key} className={part.key === 'profit' ? 'on' : ''}>
                  <i style={{ background: part.color }} />
                  <span>{part.label}</span>
                  <b className="num" style={{ fontWeight: part.key === 'profit' ? 700 : 500 }}>
                    {Math.round(shares[part.key])}%
                  </b>
                </div>
              ))}
            </div>
          </div>
          <div style={{ height: 1, background: 'var(--rd-line)', margin: '18px 0 14px' }} />
          <div className="rd-ch">
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--rd-ink)' }}>
              {comparison.previousLabel} 대비
            </span>
          </div>
          <ShareComparison comparison={comparison} shares={shares} />
          <p className="rd-foot">인건비는 아직 입력 기능이 없어요.</p>
        </>
      ) : (
        <p className="rd-empty">이 기간에 판매가 없어요.</p>
      )}
    </section>
  )
}

const DONUT_RADIUS = 56
const DONUT_LENGTH = 2 * Math.PI * DONUT_RADIUS
const DONUT_GAP = 1.5

function DonutChart({ shares, isLoss }: { shares: Shares; isLoss: boolean }) {
  const total = PARTS.reduce((sum, { key }) => sum + shares[key], 0) || 1
  const arcs = PARTS.map(({ key, color }, index) => ({
    key,
    color,
    length: (DONUT_LENGTH * shares[key]) / total,
    offset: PARTS.slice(0, index).reduce((sum, part) => sum + (DONUT_LENGTH * shares[part.key]) / total, 0),
  }))
  const percent = (key: keyof Shares) => `${Math.round(shares[key])}%`

  return (
    <div className="ring">
      <svg
        width="150"
        height="150"
        viewBox="0 0 150 150"
        role="img"
        aria-label={`매출 대비 순이익 ${percent('profit')}, 원가 ${percent('foodCost')}, 고정비 ${percent('fixedCost')}, 수수료 ${percent('channelFee')}`}
      >
        {arcs.map(({ key, color, length, offset }) => (
          <circle
            key={key}
            cx="75"
            cy="75"
            r={DONUT_RADIUS}
            fill="none"
            stroke={color}
            strokeWidth="24"
            strokeDasharray={`${Math.max(0, length - DONUT_GAP).toFixed(1)} ${(DONUT_LENGTH - length + DONUT_GAP).toFixed(1)}`}
            strokeDashoffset={(-offset).toFixed(1)}
            transform="rotate(-90 75 75)"
          />
        ))}
      </svg>
      <div>
        <span>
          <b className={classNames('num', isLoss && 'loss')}>{isLoss ? '적자' : percent('profit')}</b>
          <small>순이익률</small>
        </span>
      </div>
    </div>
  )
}

function ShareComparison({ comparison, shares }: { comparison: PeriodComparison; shares: Shares }) {
  const { open } = useUi()
  const { previousLabel, previous } = comparison
  const previousShares = calcShares(previous)

  if (isFixedCostMissing(comparison)) {
    return (
      <p className="rd-foot">
        지난 기간은 고정비를 안 넣어서 비교가 어려워요.{' '}
        <button style={{ color: 'var(--rd-coral-t)', fontWeight: 700 }} onClick={() => open({ kind: 'fixedCost' })}>
          넣으러 가기
        </button>
      </p>
    )
  }
  if (previous.net <= 0) return <p className="rd-foot">비교할 기간에 판매 기록이 없어요.</p>
  return (
    <>
      <ShareBar label="이번" shares={shares} isCurrent />
      <ShareBar label="이전" shares={previousShares} />
      <p className="rd-foot" style={{ fontSize: 13, color: 'var(--rd-ink2)' }}>
        {previousLabel}보다 <PointChange current={shares.profit} previous={previousShares.profit} />
      </p>
    </>
  )
}

function ShareBar({ label, shares, isCurrent }: { label: string; shares: Shares; isCurrent?: boolean }) {
  return (
    <div className={classNames('rd-cmp', isCurrent && 'cur')}>
      <span>{label}</span>
      <div>
        {PARTS.map(({ key, color }) => (
          <i key={key} style={{ width: `${shares[key]}%`, background: color }} />
        ))}
      </div>
      <b className="num">{Math.round(shares.profit)}%</b>
    </div>
  )
}
