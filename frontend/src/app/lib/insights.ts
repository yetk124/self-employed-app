/** 홈·장부 안내 문구, 알림, 거래 내역 */
import type { AppState, Menu } from '../types'
import { dailyGoal, dayStats, goalStreak, isOffDay, menuCost, menuSales } from './calc'
import {
  addDays,
  dateKey,
  daysInMonth,
  formatTime,
  now,
  startOfToday,
  toDateKey,
  todayKey,
  weekDates,
  WEEKDAYS,
} from './date'
import { formatWon } from './format'
import { costWarnRate, prefs } from './prefs'

const WEEKDAY_SAMPLE_DAYS = 56

/** 알림을 눌렀을 때 이동할 주소, 또는 오늘 판매 입력 */
export type AlertAction = { go: string } | { sales: true }

/** 이번 주에 이익이 가장 큰 메뉴. 이번 주 판매가 없으면 지난주를 본다. */
export function bestMenuOfWeek(state: AppState) {
  const thisWeek = weekDates(now())
  const lastWeek = thisWeek.map((date) => addDays(date, -7))
  const [current] = menuSales(state, thisWeek.map(toDateKey))
  if (current) return { ...current, period: '이번 주' }
  const [previous] = menuSales(state, lastWeek.map(toDateKey))
  return previous ? { ...previous, period: '지난주' } : null
}

const costRate = (state: AppState, menu: Menu) => (menu.price ? menuCost(state, menu) / menu.price : 0)

export interface Alert {
  title: string
  detail: string
  action: AlertAction
}

export function listAlerts(state: AppState): Alert[] {
  const today = todayKey()
  const { warnAlert, costWarn } = prefs.get()
  const result: Alert[] = []

  const isClosed = formatTime(now()) >= (state.settings.close || '21:30')
  if (isClosed && !isOffDay(state, today) && !dayStats(state, today).count) {
    result.push({ title: '영업이 끝났어요', detail: '오늘 매출을 1분 만에 입력해 주세요.', action: { sales: true } })
  }

  if (warnAlert) {
    for (const menu of state.menus) {
      const rate = costRate(state, menu)
      if (rate < costWarnRate()) continue
      result.push({
        title: `${menu.name} 원가율 ${Math.round(rate * 100)}%`,
        detail: `${costWarn}%를 넘었어요. 가격이나 레시피 양을 점검해 보세요.`,
        action: { go: '/manage' },
      })
    }
  }

  const goal = dailyGoal(state)
  const streak = goalStreak(state, goal)
  if (streak >= 2) {
    result.push({
      title: `${streak}일 연속 목표 달성 중`,
      detail: `하루 목표 ${formatWon(goal)}을 계속 채우고 있어요.`,
      action: { go: '/ledger' },
    })
  }
  return result
}

/** 최근 8주 평균 매출이 가장 높은 요일과 낮은 요일 */
export function weekdayTrend(state: AppState) {
  const today = startOfToday()
  const totals = WEEKDAYS.map((name) => ({ name, revenue: 0, days: 0 }))
  for (let daysAgo = 1; daysAgo <= WEEKDAY_SAMPLE_DAYS; daysAgo++) {
    const date = addDays(today, -daysAgo)
    const stats = dayStats(state, toDateKey(date))
    if (!stats.count) continue
    const total = totals[date.getDay()]
    total.revenue += stats.revenue
    total.days++
  }

  const averages = totals
    .filter(({ days }) => days)
    .map(({ name, revenue, days }) => ({ name, average: revenue / days }))
  if (!averages.length) return null
  const best = averages.reduce((a, b) => (b.average > a.average ? b : a))
  const worst = averages.reduce((a, b) => (b.average < a.average ? b : a))
  return { best: best.name, worst: worst.name }
}

export type TransactionKind = 'sale' | 'buy' | 'fix'

export interface Transaction {
  kind: TransactionKind
  id?: string
  date: string
  /** 정렬용 키. 같은 날에는 매출, 영수증, 고정비 순으로 보인다. */
  sortKey: string
  time?: string
  title: string
  detail: string
  /** 매출은 양수, 지출은 음수 */
  amount: number
}

/** 한 달 거래 내역 (최근순) */
export function listTransactions(state: AppState, year: number, month: number): Transaction[] {
  const from = dateKey(year, month, 1)
  const to = dateKey(year, month, daysInMonth(year, month))
  const isInMonth = ({ date }: { date: string }) => date >= from && date <= to

  const sales = Object.keys(state.sales)
    .map((date) => ({ date }))
    .filter(isInMonth)
    .map(({ date }) => ({ date, stats: dayStats(state, date) }))
    .filter(({ stats }) => stats.count)
    .map(({ date, stats }): Transaction => ({
      kind: 'sale',
      date,
      sortKey: `${date}T23`,
      title: date === todayKey() ? '오늘 매출' : '하루 매출',
      detail: `홀·포장 ${stats.count}개`,
      amount: stats.revenue,
    }))

  const purchases = state.receipts.filter(isInMonth).map((receipt): Transaction => {
    const time = receipt.savedAt ? formatTime(new Date(receipt.savedAt)) : ''
    return {
      kind: 'buy',
      id: receipt.id,
      date: receipt.date,
      sortKey: `${receipt.date}T${time.replace(':', '') || '12'}`,
      time,
      title: receipt.store || '영수증',
      detail: `단가 반영 ${receipt.count || 0}개`,
      amount: -(Number(receipt.total) || 0),
    }
  })

  const fixedCosts = state.fixed.filter(isInMonth).map((cost): Transaction => ({
    kind: 'fix',
    id: cost.id,
    date: cost.date,
    sortKey: `${cost.date}T09`,
    title: cost.name,
    detail: '',
    amount: -(Number(cost.amount) || 0),
  }))

  return [...sales, ...purchases, ...fixedCosts].sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1))
}
