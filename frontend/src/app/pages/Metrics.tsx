import { useState } from 'react'
import { ChangeRate } from '../components/ChangeRate'
import Icon from '../components/Icon'
import PageHeader from '../components/PageHeader'
import { periodRange, summarizePeriod, type PeriodRange } from '../lib/calc'
import { dateKeysBetween, monthAndDay, parseDateKey, shiftDateKey, todayKey } from '../lib/date'
import { formatNumber, formatWon } from '../lib/format'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'
import BreakEvenCard from './metrics/BreakEvenCard'
import KpiCard from './metrics/KpiCard'
import ProfitShareCard from './metrics/ProfitShareCard'
import RevenueTrendCard from './metrics/RevenueTrendCard'
import TopMenusCard from './metrics/TopMenusCard'
import { isFixedCostMissing, trendDates, type MetricsPeriod, type PeriodComparison } from './metrics/comparison'

const PERIODS: { key: MetricsPeriod; label: string }[] = [
  { key: 'day', label: '오늘' },
  { key: 'week', label: '이번 주' },
  { key: 'month', label: '이번 달' },
  { key: 'custom', label: '직접' },
]

function customRange(from: string, to: string): PeriodRange {
  const dates = dateKeysBetween(parseDateKey(from), parseDateKey(to < from ? from : to))
  const [start, end] = [monthAndDay(from), monthAndDay(to)]
  return {
    label: `${start.month}.${start.day} – ${end.month}.${end.day}`,
    dates,
    previousLabel: '바로 전 같은 기간',
    previousDates: dates.map((date) => shiftDateKey(date, -dates.length)),
  }
}

export default function Metrics() {
  const state = useStore()
  const { go } = useUi()
  const [period, setPeriod] = useState<MetricsPeriod>('month')
  const [from, setFrom] = useState(() => shiftDateKey(todayKey(), -6))
  const [to, setTo] = useState(todayKey)

  const range = period === 'custom' ? customRange(from, to) : periodRange(period)
  // 한 달은 실제로 낸 고정비를, 더 짧은 기간은 하루치로 나눈 고정비를 쓴다
  const paidFixedOnly = period === 'month'
  const comparison: PeriodComparison = {
    ...range,
    ...trendDates(period, range),
    period,
    current: summarizePeriod(state, range.dates, paidFixedOnly),
    previous: summarizePeriod(state, range.previousDates, paidFixedOnly),
  }
  const hasSales = comparison.current.count > 0

  return (
    <>
      <PageHeader
        title={
          <span style={{ display: 'flex', alignItems: 'center', gap: 2, marginLeft: -10 }}>
            <button className="rd-iconbtn" onClick={() => go('/')} aria-label="홈으로">
              <Icon name="left" />
            </button>
            지표
          </span>
        }
      />
      <div className="rd-stack">
        <div className="rd-strip">
          <div className="rd-seg" role="tablist" aria-label="기간">
            {PERIODS.map(({ key, label }) => (
              <button key={key} role="tab" aria-selected={period === key} onClick={() => setPeriod(key)}>
                {label}
              </button>
            ))}
          </div>
          {period === 'custom' && (
            <div className="rd-dates">
              <DateInput name="mx-a" label="시작 날짜" value={from} onChange={setFrom} />
              <span>~</span>
              <DateInput name="mx-b" label="끝 날짜" value={to} onChange={setTo} />
            </div>
          )}
        </div>

        {hasSales ? (
          <>
            <ProfitCard comparison={comparison} />
            <RevenueTrendCard comparison={comparison} />
            <ProfitShareCard comparison={comparison} />
          </>
        ) : (
          <NoSalesCard />
        )}
        <BreakEvenCard />
        {hasSales && (
          <>
            <TopMenusCard dates={comparison.dates} />
            <KpiCard comparison={comparison} />
            <p className="rd-foot" style={{ margin: '0 6px', display: 'flex', gap: 4, alignItems: 'center' }}>
              <Icon name="bulb" width={14} height={14} />
              객단가는 판매 메뉴 수를 고객 수로, 회전율은 홀 메뉴 2개를 테이블 1번 이용으로 추정해요.
            </p>
          </>
        )}
      </div>
    </>
  )
}

interface DateInputProps {
  name: string
  label: string
  value: string
  onChange: (date: string) => void
}

function DateInput({ name, label, value, onChange }: DateInputProps) {
  return (
    <input
      type="date"
      value={value}
      max={todayKey()}
      onChange={(event) => event.target.value && onChange(event.target.value)}
      aria-label={label}
      name={name}
    />
  )
}

function NoSalesCard() {
  const { openTodaySales } = useUi()
  return (
    <section className="rd-card rd-blank" aria-label="기록 없음">
      <img src="/img/mascot.webp" width="96" height="120" alt="" />
      <b>이 기간에는 판매 기록이 없어요</b>
      <p>하루만 입력해도 남은 돈과 이익률을 바로 볼 수 있어요.</p>
      <button className="rd-cta" onClick={openTodaySales}>
        오늘 판매 입력하기
      </button>
    </section>
  )
}

function ProfitCard({ comparison }: { comparison: PeriodComparison }) {
  const { label, previousLabel, current, previous } = comparison
  const spend = current.foodCost + current.channelFee + current.fixedCost
  const isComparable = previous.profit > 0 && !isFixedCostMissing(comparison)
  return (
    <section className="rd-card" aria-label="남은 돈">
      <div className="rd-sub">{label} 남은 돈</div>
      <div className="rd-big num" style={{ fontSize: 32, marginTop: 4 }}>
        {current.profit < 0 && '−'}
        {formatWon(Math.abs(current.profit))}
      </div>
      {isComparable && (
        <div style={{ fontSize: 12.5, color: 'var(--rd-mut)', marginTop: 2 }}>
          {previousLabel}보다 <ChangeRate current={current.profit} previous={previous.profit} />
        </div>
      )}
      <div className="rd-sum3">
        <div>
          <small>매출</small>
          <b className="num">{formatNumber(Math.round(current.net))}</b>
        </div>
        <div>
          <small>나간 돈</small>
          <b className="num">{formatNumber(Math.round(spend))}</b>
        </div>
      </div>
      {current.isFixedEstimated && <p className="rd-foot">이번 달 고정비를 아직 안 넣어서 지난달 값으로 계산했어요.</p>}
    </section>
  )
}
