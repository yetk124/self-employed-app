import { ChangeRate } from '../../components/ChangeRate'
import { classNames } from '../../lib/classNames'
import { dayStats, isOffDay } from '../../lib/calc'
import { addDays, dateKeysBetween, startOfToday, toDateKey, weekdayOf, WEEKDAYS } from '../../lib/date'
import { formatManwon } from '../../lib/format'
import { useStore } from '../../state/store'
import type { AppState } from '../../types'

const MAX_BAR_HEIGHT = 100
const MIN_BAR_HEIGHT = 4

function weekRevenues(state: AppState, lastDay: Date) {
  return dateKeysBetween(addDays(lastDay, -6), lastDay).map((date) => ({
    date,
    revenue: dayStats(state, date).revenue,
  }))
}

const totalRevenue = (days: { revenue: number }[]) => days.reduce((sum, day) => sum + day.revenue, 0)

export default function WeekCard() {
  const state = useStore()
  const today = startOfToday()
  const days = weekRevenues(state, today).map((day) => ({
    ...day,
    isToday: day.date === toDateKey(today),
    label: day.date === toDateKey(today) ? '오늘' : WEEKDAYS[weekdayOf(day.date)],
  }))
  const total = totalRevenue(days)
  const previousTotal = totalRevenue(weekRevenues(state, addDays(today, -7)))
  const highest = Math.max(1, ...days.map((day) => day.revenue))
  const summary = days.map((day) => `${day.label} ${formatManwon(day.revenue)}만원`).join(', ')

  return (
    <section className="rd-card" aria-labelledby="h-7">
      <div className="rd-ch">
        <h2 className="rd-h2" id="h-7">
          최근 7일 매출
        </h2>
        <span className="rd-aside">단위: 만원</span>
      </div>
      <p className="rd-sub" style={{ margin: '6px 0 0' }}>
        <span className="num">{formatManwon(total)}만원</span>
        {previousTotal > 0 && (
          <>
            {' '}
            · 그 전 7일보다 <ChangeRate current={total} previous={previousTotal} />
          </>
        )}
      </p>
      <div className="rd-bars" role="img" aria-label={`최근 7일 매출: ${summary}`}>
        {days.map(({ date, revenue, label, isToday }) => (
          <div key={date} className={classNames(isToday && 'now', !revenue && 'off')}>
            <span className="v num">{revenue ? formatManwon(revenue) : isOffDay(state, date) ? '휴무' : '–'}</span>
            <i style={{ height: Math.max(MIN_BAR_HEIGHT, Math.round((revenue / highest) * MAX_BAR_HEIGHT)) }} />
            <span className="l">{label}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
