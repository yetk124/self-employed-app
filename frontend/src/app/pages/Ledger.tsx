import { useSearchParams } from 'react-router'
import { ChangeRate } from '../components/ChangeRate'
import MonthNav from '../components/MonthNav'
import PageHeader from '../components/PageHeader'
import TransactionList from '../components/TransactionList'
import { countOpenDays, monthSummary, rangeSummary } from '../lib/calc'
import { daysInMonth, monthAndDay, now, weekdayOf, WEEKDAYS } from '../lib/date'
import { formatManwon, formatNumber, formatSignedWon } from '../lib/format'
import { listTransactions, weekdayTrend, type Transaction } from '../lib/insights'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'
import { useMonth } from '../state/useMonth'
import LedgerCalendar from './ledger/LedgerCalendar'

const VISIBLE_TRANSACTIONS = 12

type Month = ReturnType<typeof useMonth>

export default function Ledger() {
  const state = useStore()
  const [params] = useSearchParams()
  const month = useMonth(params.get('d'))
  const transactions = listTransactions(state, month.year, month.month)

  return (
    <>
      <PageHeader title="장부" right={<MonthNav month={month} />} />
      <div className="rd-stack">
        {transactions.length ? <SummaryCard month={month} /> : <EmptyMonthCard monthLabel={month.monthLabel} />}
        <LedgerCalendar month={month} />
        {!month.isFuture && <RevenueCard month={month} />}
        <WeekdayTip />
        {transactions.length > 0 && <TransactionsCard month={month} transactions={transactions} />}
      </div>
    </>
  )
}

function EmptyMonthCard({ monthLabel }: { monthLabel: string }) {
  return (
    <section className="rd-card rd-blank row" aria-label={`${monthLabel} 요약`}>
      <img src="/img/mascot.webp" width="72" height="90" alt="" />
      <span>
        <b>{monthLabel} 기록이 아직 없어요</b>
        <p>아래 달력에서 날짜를 누르면 지난 판매도 넣을 수 있어요.</p>
      </span>
    </section>
  )
}

const withoutUnit = (amount: number) => formatNumber(Math.round(amount))

function SummaryCard({ month }: { month: Month }) {
  const state = useStore()
  const { year, monthLabel, previous, isCurrent, isFuture } = month
  const lastDay = isCurrent ? now().getDate() : daysInMonth(year, month.month)
  const { revenue, spend, profit } = monthSummary(state, year, month.month, lastDay)
  const { count } = rangeSummary(state, year, month.month, 1, lastDay)
  const previousLastDay = Math.min(lastDay, daysInMonth(previous.year, previous.month))
  const previousRevenue = rangeSummary(state, previous.year, previous.month, 1, previousLastDay).revenue

  return (
    <section className="rd-card" aria-label={`${monthLabel} 요약`}>
      <div className="rd-sub">{isCurrent ? `${monthLabel} 1일 ~ 오늘 남은 돈` : `${monthLabel} 남은 돈`}</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="rd-big num" style={{ fontSize: 30 }}>
          {formatSignedWon(profit)}
        </span>
        {profit > 0 && (
          <img src="/img/mascot-happy.webp" width="46" height="58" alt="" style={{ width: 46, height: 'auto' }} />
        )}
      </div>
      <div className="rd-sum3">
        <div className="pink">
          <small>매출</small>
          <b className="num">{withoutUnit(revenue)}</b>
        </div>
        <div>
          <small>지출</small>
          <b className="num">{withoutUnit(spend)}</b>
        </div>
        <div>
          <small>판매량</small>
          <b className="num">{formatNumber(count)}개</b>
        </div>
      </div>
      {!isFuture && previousRevenue > 0 && (
        <p className="rd-foot" style={{ marginTop: 10 }}>
          지난달 같은 기간보다 매출 <ChangeRate current={revenue} previous={previousRevenue} />
        </p>
      )}
    </section>
  )
}

/** 지난달은 확정 매출, 이번 달은 영업일 평균으로 계산한 예상 매출을 보여 준다. */
function RevenueCard({ month }: { month: Month }) {
  const state = useStore()
  const { year, monthLabel, previous, isCurrent } = month
  const { revenue } = rangeSummary(state, year, month.month, 1, daysInMonth(year, month.month))
  if (revenue <= 0) return null

  const openDays = countOpenDays(state, year, month.month)
  const expected = isCurrent && openDays.elapsed ? Math.round((revenue / openDays.elapsed) * openDays.total) : revenue
  const previousDays = daysInMonth(previous.year, previous.month)
  const previousRevenue = rangeSummary(state, previous.year, previous.month, 1, previousDays).revenue
  const difference = expected - previousRevenue
  const [increased, decreased] = isCurrent ? ['더 벌 것 같아요', '덜 벌 것 같아요'] : ['늘었어요', '줄었어요']

  return (
    <section className="rd-card" aria-labelledby="h-proj">
      <div className="rd-ch">
        <h2 className="rd-h2" id="h-proj">
          {isCurrent ? `${monthLabel} 예상 매출` : `${monthLabel} 매출`}
        </h2>
        {isCurrent && <span className="rd-aside">남은 영업일 {openDays.total - openDays.elapsed}일</span>}
      </div>
      <div className="rd-mid num" style={{ fontSize: 28, marginTop: 8 }}>
        {formatManwon(expected)}만원
      </div>
      {previousRevenue > 0 && (
        <div className="rd-sub" style={{ color: 'var(--rd-ink2)', marginTop: 2 }}>
          {previous.month + 1}월보다{' '}
          <b className="num" style={{ color: 'var(--rd-ink)' }}>
            {formatManwon(Math.abs(difference))}만원
          </b>{' '}
          {difference >= 0 ? increased : decreased}
        </div>
      )}
      {isCurrent && (
        <>
          <div className="rd-proj" aria-hidden="true">
            <i style={{ width: `${Math.min(100, (revenue / expected) * 100).toFixed(1)}%` }} />
            <i style={{ flex: 1 }} />
          </div>
          <div className="rd-axis">
            <span className="num">지금까지 {formatManwon(revenue)}만</span>
            <span className="num">예상 {formatManwon(expected)}만</span>
          </div>
        </>
      )}
    </section>
  )
}

function WeekdayTip() {
  const trend = weekdayTrend(useStore())
  if (!trend) return null
  return (
    <div className="rd-tip" style={{ alignItems: 'flex-end', padding: '16px 16px 0', overflow: 'hidden' }}>
      <div style={{ flex: 1, paddingBottom: 16 }}>
        <span className="t">셰프의 한 줄 분석</span>
        <p>
          <b>{trend.best}요일</b> 매출이 가장 높고 <b>{trend.worst}요일</b>이 가장 낮아요. {trend.worst}요일엔 점심
          세트처럼 손님을 부르는 메뉴를 고민해 보세요.
        </p>
      </div>
      <img src="/img/mascot-sad.webp" width="70" height="90" alt="" style={{ width: 70 }} />
    </div>
  )
}

function groupByDate(transactions: Transaction[]) {
  const groups = new Map<string, Transaction[]>()
  for (const transaction of transactions) {
    groups.set(transaction.date, [...(groups.get(transaction.date) ?? []), transaction])
  }
  return [...groups].map(([date, items]) => ({
    date,
    items,
    // 매입은 팔린 메뉴의 원가로 이미 반영되므로 합계에서 뺀다
    total: items.reduce((sum, item) => sum + (item.kind === 'buy' ? 0 : item.amount), 0),
  }))
}

function TransactionsCard({ month, transactions }: { month: Month; transactions: Transaction[] }) {
  const { open } = useUi()
  return (
    <section className="rd-card" id="sec-mtx" style={{ padding: '6px 20px 14px' }} aria-labelledby="h-mtx">
      <h2 className="sr" id="h-mtx">
        {month.monthLabel} 거래 내역
      </h2>
      {groupByDate(transactions.slice(0, VISIBLE_TRANSACTIONS)).map(({ date, items, total }) => (
        <div key={date}>
          <div className="rd-gh num">
            <span>
              {monthAndDay(date).month}월 {monthAndDay(date).day}일 ({WEEKDAYS[weekdayOf(date)]})
            </span>
            {items.length > 1 && <span>{formatSignedWon(total)}</span>}
          </div>
          <TransactionList transactions={items} />
        </div>
      ))}
      {transactions.length > VISIBLE_TRANSACTIONS && (
        <button
          className="rd-note"
          style={{ justifyContent: 'center', fontWeight: 700, marginTop: 8 }}
          onClick={() => open({ kind: 'transactions', year: month.year, month: month.month })}
        >
          {month.monthLabel} 거래 {transactions.length}건 모두 보기
        </button>
      )}
    </section>
  )
}
