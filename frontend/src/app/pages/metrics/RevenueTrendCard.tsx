import { dayStats } from '../../lib/calc'
import { monthAndDay } from '../../lib/date'
import { useStore } from '../../state/store'
import type { PeriodComparison } from './comparison'
import { linePath } from './linePath'

const WIDTH = 320
const HEIGHT = 100
/** 선이 잘리지 않도록 아래에 두는 여백까지 포함한 높이 */
const VIEW_HEIGHT = 110

const shortDate = (date: string) => `${monthAndDay(date).month}.${monthAndDay(date).day}`

export default function RevenueTrendCard({ comparison }: { comparison: PeriodComparison }) {
  const state = useStore()
  const { period, trend, previousTrend } = comparison
  const current = trend.map((date) => dayStats(state, date).revenue)
  const previous = previousTrend.map((date) => dayStats(state, date).revenue)
  const max = Math.max(1, ...current, ...previous)
  const currentPath = linePath(current, WIDTH, HEIGHT, max)

  return (
    <section className="rd-card" aria-labelledby="mx-flow">
      <div className="rd-ch">
        <h2 className="rd-h2" id="mx-flow">
          매출 흐름
        </h2>
        <span className="rd-mini">
          <span>
            <i style={{ height: 3, borderRadius: 2, background: 'var(--rd-coral)' }} />
            {period === 'day' ? '최근 7일' : '이번'}
          </span>
          <span>
            <i style={{ borderTop: '2px dashed #c9b8ae' }} />
            {period === 'month' ? '지난달' : '그 전'}
          </span>
        </span>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${VIEW_HEIGHT}`}
        style={{ display: 'block', width: '100%', height: 'auto', marginTop: 14 }}
        role="img"
        aria-label="이번 기간과 지난 기간 하루 매출 비교"
      >
        <defs>
          <linearGradient id="rd-flow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--rd-coral)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--rd-coral)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${currentPath} L${WIDTH},${VIEW_HEIGHT} L0,${VIEW_HEIGHT} Z`} fill="url(#rd-flow)" />
        <path
          d={linePath(previous, WIDTH, HEIGHT, max)}
          fill="none"
          stroke="#c9b8ae"
          strokeWidth="1.3"
          strokeDasharray="4 3"
        />
        <path d={currentPath} fill="none" stroke="var(--rd-coral)" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <div className="rd-axis num">
        <span>{shortDate(trend[0])}</span>
        <span>{shortDate(trend[trend.length - 1])}</span>
      </div>
    </section>
  )
}
