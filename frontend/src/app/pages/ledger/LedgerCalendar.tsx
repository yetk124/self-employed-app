import { classNames } from '../../lib/classNames'
import { dailyGoal, dayStats, isOffDay } from '../../lib/calc'
import { dateKey, daysInMonth, todayKey, WEEKDAYS } from '../../lib/date'
import { formatCompact, formatWon } from '../../lib/format'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'
import type { useMonth } from '../../state/useMonth'
import type { AppState } from '../../types'

interface CalendarDay {
  date: string
  day: number
  weekday: number
  revenue: number
  spend: number
  hasSales: boolean
  isOff: boolean
  isFuture: boolean
}

function buildCalendar(state: AppState, year: number, month: number): CalendarDay[] {
  const today = todayKey()
  return Array.from({ length: daysInMonth(year, month) }, (_, index) => {
    const day = index + 1
    const date = dateKey(year, month, day)
    const stats = dayStats(state, date)
    const isFuture = date > today
    const fixedCost = state.fixed
      .filter((cost) => cost.date === date)
      .reduce((sum, cost) => sum + (Number(cost.amount) || 0), 0)
    return {
      date,
      day,
      weekday: new Date(year, month, day).getDay(),
      revenue: stats.revenue,
      spend: isFuture ? 0 : stats.cost + stats.fee + fixedCost,
      hasSales: stats.count > 0,
      isOff: !stats.count && isOffDay(state, date),
      isFuture,
    }
  })
}

export default function LedgerCalendar({ month }: { month: ReturnType<typeof useMonth> }) {
  const state = useStore()
  const goal = dailyGoal(state)
  const days = buildCalendar(state, month.year, month.month)
  const saleDays = days.filter((day) => day.hasSales)
  const goalDays = saleDays.filter((day) => day.revenue >= goal)

  return (
    <section className="rd-card" style={{ padding: '16px 10px 12px' }} aria-labelledby="h-cal">
      <h2 className="sr" id="h-cal">
        {month.monthLabel} 달력
      </h2>
      <div className="rd-cal">
        {WEEKDAYS.map((name, weekday) => (
          <div key={name} className={classNames('wd', weekday === 0 && 'sun')}>
            {name}
          </div>
        ))}
        {Array.from({ length: days[0].weekday }, (_, index) => (
          <div key={index} />
        ))}
        {days.map((day) => (
          <DayCell key={day.date} day={day} monthLabel={month.monthLabel} />
        ))}
      </div>
      <div className="rd-legend">
        <span>
          <b style={{ color: 'var(--rd-ink)' }}>+</b> 매출 (만원)
        </span>
        <span>
          <b>−</b> 지출 (만원)
        </span>
      </div>
      <p className="rd-foot" style={{ textAlign: 'center' }}>
        목표 {formatWon(goal)} 달성{' '}
        <b className="num" style={{ color: 'var(--rd-ink)' }}>
          {goalDays.length}일
        </b>{' '}
        / 영업 {saleDays.length}일
      </p>
    </section>
  )
}

function DayCell({ day, monthLabel }: { day: CalendarDay; monthLabel: string }) {
  const { selectedDate, setSelectedDate, open } = useUi()
  const { date, revenue, spend, hasSales, isOff, isFuture } = day
  const description = [
    `${monthLabel} ${day.day}일`,
    isOff && '휴무',
    hasSales && `매출 ${formatWon(revenue)}`,
    spend > 0 && `지출 ${formatWon(spend)}`,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <button
      className={classNames(
        'rd-day',
        isFuture && 'fut',
        date === todayKey() && 'is-today',
        date === selectedDate && 'is-sel',
        isOff && 'offd',
        day.weekday === 0 && 'sun',
      )}
      onClick={() => {
        setSelectedDate(date)
        open({ kind: 'day', date })
      }}
      aria-label={description}
    >
      <span className="n num">{day.day}</span>
      {hasSales && <span className="in num">+{formatCompact(revenue)}</span>}
      {isOff && !isFuture && <span className="offt">휴무</span>}
      {spend > 0 && <span className="out num">−{formatCompact(spend)}</span>}
    </button>
  )
}
