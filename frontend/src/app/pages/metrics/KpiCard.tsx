import { ChangeRate, PointChange } from '../../components/ChangeRate'
import { averageOrderValue, summarizePeriod, tableTurnover, type PeriodSummary } from '../../lib/calc'
import { formatManwon, formatWon } from '../../lib/format'
import { useStore } from '../../state/store'
import type { AppState } from '../../types'
import type { PeriodComparison } from './comparison'
import { linePath } from './linePath'

interface Kpi {
  name: string
  calc: (summary: PeriodSummary) => number
  format: (value: number) => string
  /** 값이 비율이면 증감을 %p 로 보여 준다. */
  isRate?: boolean
}

const createKpis = (state: AppState): Kpi[] => [
  { name: '순매출', calc: (summary) => summary.net, format: (value) => `${formatManwon(value)}만원` },
  {
    name: '원가율',
    calc: ({ net, foodCost }) => (net > 0 ? (foodCost / net) * 100 : 0),
    format: (value) => `${value.toFixed(1)}%`,
    isRate: true,
  },
  { name: '객단가', calc: averageOrderValue, format: formatWon },
  {
    name: '테이블 회전율',
    calc: (summary) => tableTurnover(state, summary),
    format: (value) => `${value.toFixed(1)}회`,
  },
]

export default function KpiCard({ comparison }: { comparison: PeriodComparison }) {
  const state = useStore()
  const { trend, previousTrend } = comparison
  const dailySummaries = trend.map((date) => summarizePeriod(state, [date]))
  const previousSummaries = previousTrend.map((date) => summarizePeriod(state, [date]))

  return (
    <section className="rd-card tight" aria-labelledby="mx-kpi">
      <div className="rd-ch" style={{ paddingTop: 12, alignItems: 'center' }}>
        <h2 className="rd-h2" id="mx-kpi">
          내가 보는 지표
        </h2>
        <span className="rd-mini">
          <span>
            <i style={{ height: 3, borderRadius: 2, background: 'var(--rd-ink)' }} />
            이번
          </span>
          <span>
            <i style={{ borderTop: '2px dashed #cdbfb7' }} />
            이전
          </span>
        </span>
      </div>
      <div className="rd-list">
        {createKpis(state).map((kpi) => (
          <KpiRow
            key={kpi.name}
            kpi={kpi}
            comparison={comparison}
            values={dailyValues(kpi, dailySummaries)}
            previousValues={dailyValues(kpi, previousSummaries)}
          />
        ))}
      </div>
    </section>
  )
}

const dailyValues = (kpi: Kpi, summaries: PeriodSummary[]) =>
  summaries.map((summary) => (summary.count ? kpi.calc(summary) : 0))

interface KpiRowProps {
  kpi: Kpi
  comparison: PeriodComparison
  values: number[]
  previousValues: number[]
}

function KpiRow({ kpi, comparison, values, previousValues }: KpiRowProps) {
  const current = kpi.calc(comparison.current)
  const previous = kpi.calc(comparison.previous)
  const Change = kpi.isRate ? PointChange : ChangeRate
  return (
    <div className="rd-kpi">
      <div className="grow">
        <small>{kpi.name}</small>
        <b className="num">{kpi.format(current)}</b>
      </div>
      <div className="r">
        <Sparkline values={values} previousValues={previousValues} color={trendColor(kpi, current, previous)} />
        <span>
          {comparison.previousLabel}보다 {previous > 0 ? <Change current={current} previous={previous} /> : <b>–</b>}
        </span>
      </div>
    </div>
  )
}

function trendColor(kpi: Kpi, current: number, previous: number) {
  const tolerance = kpi.isRate ? 0.05 : 0
  if (previous <= 0 || Math.abs(current - previous) <= tolerance) return 'var(--rd-mut2)'
  return current > previous ? 'var(--rd-up)' : 'var(--rd-down)'
}

interface SparklineProps {
  values: number[]
  previousValues: number[]
  color: string
}

function Sparkline({ values, previousValues, color }: SparklineProps) {
  const max = Math.max(Number.EPSILON, ...values, ...previousValues)
  return (
    <svg width="96" height="30" viewBox="-2 -2 94 32" aria-hidden="true">
      <path
        d={linePath(previousValues, 90, 26, max)}
        fill="none"
        stroke="#cdbfb7"
        strokeWidth="1.8"
        strokeDasharray="3 3"
      />
      <path
        d={linePath(values, 90, 26, max)}
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
