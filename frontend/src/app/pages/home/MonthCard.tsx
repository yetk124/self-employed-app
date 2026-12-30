import { ChangeRate } from '../../components/ChangeRate'
import Icon from '../../components/Icon'
import { breakEven, monthSummary } from '../../lib/calc'
import { now } from '../../lib/date'
import { formatManwon } from '../../lib/format'
import { useCountUp } from '../../lib/useCountUp'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'

export default function MonthCard() {
  const state = useStore()
  const { go } = useUi()
  const today = now()
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  const current = monthSummary(state, today.getFullYear(), today.getMonth(), today.getDate())
  const previous = monthSummary(state, lastMonth.getFullYear(), lastMonth.getMonth(), today.getDate())
  const { target, progress } = breakEven(state)
  const animatedProfit = useCountUp(current.profit)
  const isLoss = current.profit < 0

  return (
    <section className="rd-card" aria-labelledby="h-month">
      <button className="rd-more" onClick={() => go('/ledger')}>
        <h2 className="rd-h2" id="h-month">
          {today.getMonth() + 1}월 우리 가게
        </h2>
        <Icon name="chevron" />
      </button>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
        <div className="rd-kv">
          <span>매출</span>
          <span>
            <b className="num">{formatManwon(current.revenue)}만원</b>{' '}
            <small style={{ fontSize: 12 }}>
              <ChangeRate current={current.revenue} previous={previous.revenue} />
            </small>
          </span>
        </div>
        <div className="rd-kv">
          <span>지출</span>
          <b className="num">{formatManwon(current.spend)}만원</b>
        </div>
        <div style={{ height: 1, background: 'var(--rd-line)' }} />
        <div className={`rd-kv total ${isLoss ? 'neg' : 'pos'}`}>
          <span>
            남은 돈{current.revenue > 0 && <small>{isLoss ? '아직 지출이 더 많아요' : '이번 달 벌어둔 돈'}</small>}
          </span>
          <b className="num">{formatManwon(animatedProfit)}만원</b>
        </div>
      </div>
      {target && (
        <button className="rd-note" style={{ marginTop: 16 }} onClick={() => go('/metrics#mx-bep')}>
          <span>손익분기점 {formatManwon(target)}만원</span>
          <b className="num" style={{ color: 'var(--rd-ink)' }}>
            {Math.round(progress * 100)}% 달성
          </b>
        </button>
      )}
    </section>
  )
}
