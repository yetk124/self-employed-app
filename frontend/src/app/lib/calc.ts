/**
 * 원가·마진·매출 계산.
 * 식자재 단가, 메뉴 판매가, 레시피는 날짜별 이력(hist)을 가진다.
 * 과거 날짜의 매출과 이익은 그 날짜에 유효했던 값으로 계산하므로 오늘 단가를 바꿔도 달라지지 않는다.
 */
import type { AppState, Channel, FixedCost, IngPrice, Ingredient, Menu, MenuVersion, RecipeItem } from '../types'
import {
  addDays,
  daysInMonth,
  toDateKey,
  dateKey,
  dateKeysBetween,
  startOfToday,
  startOfWeek,
  todayKey,
  weekdayOf,
} from './date'

/** 이력이 없던 데이터의 시작일 */
export const HISTORY_START = '2000-01-01'

/** 이 비율부터 원가율이 높다고 안내한다 */
export const HIGH_COST_RATE = 0.4

const DEFAULT_DAILY_GOAL = 300_000
const DEFAULT_TABLE_COUNT = 12
/** 방문 기록이 없어 홀에서 팔린 메뉴 2개를 1팀으로 본다 */
const MENUS_PER_TABLE_VISIT = 2

type Dated = { from: string }
type RecipeCosting = Pick<AppState, 'ings'>

const toNumber = (value: unknown) => Number(value) || 0
const sumBy = <T>(items: T[], pick: (item: T) => number) => items.reduce((sum, item) => sum + pick(item), 0)

/** 해당 날짜에 유효한 이력. 첫 이력보다 이전 날짜면 첫 이력을 쓴다. */
export function entryAt<T extends Dated>(history: T[] | undefined, date: string): T | null {
  let current: T | null = null
  for (const entry of history ?? []) {
    if (entry.from <= date && (!current || entry.from >= current.from)) current = entry
  }
  return current ?? history?.[0] ?? null
}

export function addHistory<T extends Dated>(history: T[], entry: T) {
  const index = history.findIndex((item) => item.from === entry.from)
  if (index >= 0) history[index] = entry
  else history.push(entry)
  history.sort((a, b) => (a.from < b.from ? -1 : 1))
}

export const ingredientHistory = ({ hist, buyPrice, buyQty }: Ingredient): IngPrice[] =>
  (hist ?? [{ from: HISTORY_START, buyPrice, buyQty }]).map((entry) => ({ ...entry }))

export const menuHistory = ({ hist, price, items }: Menu): MenuVersion[] =>
  (hist ?? [{ from: HISTORY_START, price, items }]).map((version) => ({
    ...version,
    items: version.items.map((item) => ({ ...item })),
  }))

/** buyPrice, buyQty 를 오늘 유효한 이력에 맞춘다. */
export function syncCurrentPrice(ingredient: Ingredient) {
  const current = entryAt(ingredient.hist, todayKey())
  if (!current) return
  ingredient.buyPrice = current.buyPrice
  ingredient.buyQty = current.buyQty
}

export function fillMissingHistory(state: AppState) {
  for (const ingredient of state.ings) {
    if (!Array.isArray(ingredient.hist)) ingredient.hist = ingredientHistory(ingredient)
  }
  for (const menu of state.menus) {
    if (!Array.isArray(menu.hist)) menu.hist = menuHistory(menu)
  }
}

export const findIngredient = (state: RecipeCosting, id: string) =>
  state.ings.find((ingredient) => ingredient.id === id)

export const unitPrice = (price?: Pick<Ingredient, 'buyPrice' | 'buyQty'> | null) =>
  price && price.buyQty > 0 ? price.buyPrice / price.buyQty : 0

export const unitPriceAt = (ingredient: Ingredient | undefined, date: string) =>
  unitPrice(entryAt(ingredient?.hist, date) ?? ingredient)

export const countMenusUsing = (state: AppState, ingredientId: string) =>
  state.menus.filter((menu) => menu.items.some((item) => item.ing === ingredientId)).length

/** 처음 등록한 뒤 단가를 바꾼 적이 있으면 마지막으로 바꾼 날짜 */
export function lastPriceChange(ingredient: Ingredient) {
  const history = ingredientHistory(ingredient)
  return history.length > 1 ? history[history.length - 1].from : null
}

/** 현재 단가 기준 메뉴 1개 원가 */
export const menuCost = (state: RecipeCosting, menu: { items: RecipeItem[] }) =>
  sumBy(menu.items, (item) => unitPrice(findIngredient(state, item.ing)) * toNumber(item.qty))

/** 해당 채널에서 1개 팔 때 남는 금액 */
export const channelMargin = (state: RecipeCosting, menu: { price: number; items: RecipeItem[] }, channel: Channel) =>
  menu.price - menuCost(state, menu) - channelFee(menu.price, channel)

const channelFee = (price: number, channel: Pick<Channel, 'fee' | 'fixed'>) =>
  (price * channel.fee) / 100 + toNumber(channel.fixed)

export const menuAt = (menu: Menu, date: string): { price: number; items: RecipeItem[] } =>
  entryAt(menu.hist, date) ?? menu

/** 해당 날짜 기준 메뉴 1개 원가. 저장 전 미리보기에서는 바뀔 식자재 목록을 ingredients 로 넘긴다. */
export const menuCostAt = (state: RecipeCosting, menu: Menu, date: string, ingredients = state.ings) =>
  sumBy(
    menuAt(menu, date).items ?? [],
    (item) => unitPriceAt(findIngredient({ ings: ingredients }, item.ing), date) * toNumber(item.qty),
  )

export interface DayStats {
  /** 순매출 = 총매출 − 할인 − 환불 */
  revenue: number
  gross: number
  discount: number
  refund: number
  cost: number
  fee: number
  profit: number
  count: number
  menus: MenuSales[]
}

export function dayStats(state: AppState, date: string): DayStats {
  const adjustment = state.adj[date]
  const stats: DayStats = {
    revenue: 0,
    gross: 0,
    discount: toNumber(adjustment?.disc),
    refund: toNumber(adjustment?.ref),
    cost: 0,
    fee: 0,
    profit: 0,
    count: 0,
    menus: [],
  }

  for (const [menuId, byChannel] of Object.entries(state.sales[date] ?? {})) {
    const menu = state.menus.find((m) => m.id === menuId)
    if (!menu) continue
    const { price } = menuAt(menu, date)
    const cost = menuCostAt(state, menu, date)
    let count = 0
    let profit = 0
    for (const [channelId, value] of Object.entries(byChannel)) {
      const qty = toNumber(value)
      if (!qty) continue
      const channel = state.channels.find((c) => c.id === channelId) ?? { fee: 0, fixed: 0 }
      const fee = channelFee(price, channel) * qty
      stats.gross += price * qty
      stats.cost += cost * qty
      stats.fee += fee
      count += qty
      profit += (price - cost) * qty - fee
    }
    stats.count += count
    if (count) stats.menus.push({ menu, count, profit })
  }

  stats.menus.sort((a, b) => b.profit - a.profit)
  stats.revenue = stats.gross - stats.discount - stats.refund
  stats.profit = stats.revenue - stats.cost - stats.fee
  return stats
}

export const isRegularOff = (state: AppState, date: string) => (state.settings.offDays ?? []).includes(weekdayOf(date))

/** 날짜별 지정(off/open)이 정기 휴무 요일보다 우선한다. */
export function isOffDay(state: AppState, date: string) {
  const mark = state.off[date]
  return mark ? mark === 'off' : isRegularOff(state, date)
}

/** 판매 기록이 있으면 휴무로 지정한 날이어도 영업일로 본다. */
export const isOpenDay = (state: AppState, date: string) => dayStats(state, date).count > 0 || !isOffDay(state, date)

export function toggleOffDay(state: AppState, date: string) {
  const willOpen = isOffDay(state, date)
  if (willOpen === isRegularOff(state, date)) state.off[date] = willOpen ? 'open' : 'off'
  else delete state.off[date]
}

/** 최근 4주 영업일의 평균 매출(만원 단위) */
export function averageDailyRevenue(state: AppState) {
  const today = startOfToday()
  const revenues = Array.from({ length: 28 }, (_, i) => dayStats(state, toDateKey(addDays(today, -(i + 1)))))
    .filter((stats) => stats.count)
    .map((stats) => stats.revenue)
  if (!revenues.length) return DEFAULT_DAILY_GOAL
  const average = sumBy(revenues, (revenue) => revenue) / revenues.length
  return Math.max(10_000, Math.round(average / 10_000) * 10_000)
}

export function dailyGoal(state: AppState) {
  const goal = toNumber(state.settings.goal)
  return goal > 0 ? goal : averageDailyRevenue(state)
}

/**
 * 목표를 연속으로 달성한 일수.
 * 휴무일은 건너뛰고, 영업일인데 기록이 없는 날이 3일 이어지면 끊긴 것으로 본다. 오늘은 달성했을 때만 센다.
 */
export function goalStreak(state: AppState, goal: number) {
  const today = startOfToday()
  let streak = 0
  let missingDays = 0
  for (let daysAgo = 0; daysAgo < 180; daysAgo++) {
    const isToday = daysAgo === 0
    const date = toDateKey(addDays(today, -daysAgo))
    const stats = dayStats(state, date)
    if (!stats.count) {
      if (isToday || isOffDay(state, date)) continue
      if (++missingDays >= 3) break
      continue
    }
    missingDays = 0
    if (stats.revenue >= goal) streak++
    else if (!isToday) break
  }
  return streak
}

const sumFixedCosts = (costs: FixedCost[], from: string, to: string) =>
  sumBy(
    costs.filter((cost) => cost.date >= from && cost.date <= to),
    (cost) => toNumber(cost.amount),
  )

/** year 년 month 월(0부터)의 from 일부터 to 일까지, 오늘 이전 날짜의 집계 */
function monthDayStats(state: AppState, year: number, month: number, from: number, to: number) {
  const today = todayKey()
  const result: DayStats[] = []
  for (let day = from; day <= to; day++) {
    const date = dateKey(year, month, day)
    if (date > today) break
    result.push(dayStats(state, date))
  }
  return result
}

/** 월 손익. 지출은 식자재 원가 + 채널 비용 + 고정비(낸 날 전액)이다. */
export function monthSummary(state: AppState, year: number, month: number, upto: number | null) {
  const lastDay = Math.min(upto || Infinity, daysInMonth(year, month))
  const days = monthDayStats(state, year, month, 1, lastDay)
  const revenue = sumBy(days, (day) => day.revenue)
  const fixed = sumFixedCosts(state.fixed, dateKey(year, month, 1), dateKey(year, month, lastDay))
  const spend = sumBy(days, (day) => day.cost) + sumBy(days, (day) => day.fee) + fixed
  return { revenue, spend, profit: revenue - spend }
}

export function rangeSummary(state: AppState, year: number, month: number, from: number, to: number) {
  const days = monthDayStats(state, year, month, from, to)
  return { revenue: sumBy(days, (day) => day.revenue), count: sumBy(days, (day) => day.count) }
}

/** 월 고정비. 아직 입력하지 않은 달은 지난달 금액으로 추정한다. */
export function monthFixedCost(state: AppState, year: number, month: number) {
  const totalOf = (first: Date) => {
    const prefix = toDateKey(first).slice(0, 7)
    return sumBy(
      state.fixed.filter((cost) => cost.date.startsWith(prefix)),
      (cost) => toNumber(cost.amount),
    )
  }
  const current = totalOf(new Date(year, month, 1))
  if (current) return { amount: current, isEstimated: false }
  const previous = totalOf(new Date(year, month - 1, 1))
  return { amount: previous, isEstimated: previous > 0 }
}

export interface PeriodSummary {
  gross: number
  /** 순매출 */
  net: number
  foodCost: number
  channelFee: number
  fixedCost: number
  /** 고정비에 지난달 추정치가 섞였는지 */
  isFixedEstimated: boolean
  profit: number
  /** 공헌이익률 = (순매출 − 원가 − 채널 비용) ÷ 순매출 */
  contributionRate: number
  count: number
  hallCount: number
  openDays: number
}

/**
 * 기간 손익. dates 는 오름차순 날짜 목록이다.
 * 고정비는 하루치로 나눠 더하고, paidFixedOnly 면 기간 안에 실제로 낸 금액만 더한다.
 */
export function summarizePeriod(state: AppState, dates: string[], paidFixedOnly = false): PeriodSummary {
  const today = todayKey()
  const pastDates = dates.filter((date) => date <= today)
  const days = pastDates.map((date) => dayStats(state, date))
  const gross = sumBy(days, (day) => day.gross)
  const net = gross - sumBy(days, (day) => day.discount) - sumBy(days, (day) => day.refund)
  const foodCost = sumBy(days, (day) => day.cost)
  const fee = sumBy(days, (day) => day.fee)
  const fixed = paidFixedOnly ? paidFixedCost(state, pastDates) : dailyFixedCost(state, pastDates)

  return {
    gross,
    net,
    foodCost,
    channelFee: fee,
    fixedCost: fixed.amount,
    isFixedEstimated: fixed.isEstimated,
    profit: net - foodCost - fee - fixed.amount,
    contributionRate: net > 0 ? (net - foodCost - fee) / net : 0,
    count: sumBy(days, (day) => day.count),
    hallCount: sumBy(pastDates, (date) =>
      sumBy(Object.values(state.sales[date] ?? {}), (byChannel) => toNumber(byChannel.hall)),
    ),
    openDays: pastDates.filter((date, i) => days[i].count > 0 || !isOffDay(state, date)).length,
  }
}

const paidFixedCost = (state: AppState, dates: string[]) => ({
  amount: dates.length ? sumFixedCosts(state.fixed, dates[0], dates[dates.length - 1]) : 0,
  isEstimated: false,
})

function dailyFixedCost(state: AppState, dates: string[]) {
  const costs = dates.map((date) => {
    const [year, month] = date.split('-').map(Number)
    const { amount, isEstimated } = monthFixedCost(state, year, month - 1)
    return { amount: amount / daysInMonth(year, month - 1), isEstimated }
  })
  return { amount: sumBy(costs, (cost) => cost.amount), isEstimated: costs.some((cost) => cost.isEstimated) }
}

export interface MenuSales {
  menu: Menu
  count: number
  profit: number
}

/** 기간 동안의 메뉴별 판매 개수와 이익, 이익이 큰 순서 */
export function menuSales(state: AppState, dates: string[]): MenuSales[] {
  const today = todayKey()
  const totals = new Map<string, MenuSales>()
  for (const date of dates.filter((key) => key <= today)) {
    for (const { menu, count, profit } of dayStats(state, date).menus) {
      const total = totals.get(menu.id) ?? { menu, count: 0, profit: 0 }
      total.count += count
      total.profit += profit
      totals.set(menu.id, total)
    }
  }
  return [...totals.values()].sort((a, b) => b.profit - a.profit)
}

export type Period = 'day' | 'week' | 'month'

export interface PeriodRange {
  label: string
  dates: string[]
  previousLabel: string
  previousDates: string[]
}

/** 선택한 기간(오늘까지)과 비교할 이전 기간 */
export function periodRange(period: Period): PeriodRange {
  const today = startOfToday()
  if (period === 'day') {
    return {
      label: '오늘',
      dates: [toDateKey(today)],
      previousLabel: '지난주 같은 요일',
      previousDates: [toDateKey(addDays(today, -7))],
    }
  }
  if (period === 'week') {
    const monday = startOfWeek(today)
    return {
      label: '이번 주',
      dates: dateKeysBetween(monday, today),
      previousLabel: '지난주 같은 기간',
      previousDates: dateKeysBetween(addDays(monday, -7), addDays(today, -7)),
    }
  }
  const year = today.getFullYear()
  const month = today.getMonth()
  const previousEnd = Math.min(today.getDate(), daysInMonth(year, month - 1))
  return {
    label: '이번 달',
    dates: dateKeysBetween(new Date(year, month, 1), today),
    previousLabel: '지난달 같은 기간',
    previousDates: dateKeysBetween(new Date(year, month - 1, 1), new Date(year, month - 1, previousEnd)),
  }
}

/** 손익분기점 매출 = 월 고정비 ÷ 최근 30일 공헌이익률. 계산할 수 없으면 target 이 null 이다. */
export function breakEven(state: AppState) {
  const today = startOfToday()
  const { contributionRate } = summarizePeriod(state, dateKeysBetween(addDays(today, -29), today))
  const fixed = monthFixedCost(state, today.getFullYear(), today.getMonth())
  const target = contributionRate > 0 && fixed.amount > 0 ? fixed.amount / contributionRate : null
  const { net } = summarizePeriod(state, periodRange('month').dates)
  return {
    contributionRate,
    fixedCost: fixed.amount,
    isFixedEstimated: fixed.isEstimated,
    target,
    /** 이번 달 매출이 손익분기점에 도달한 비율 */
    progress: target ? net / target : 0,
  }
}

/** 한 달의 영업일 수(total)와 오늘까지 지난 영업일 수(elapsed) */
export function countOpenDays(state: AppState, year: number, month: number) {
  const today = todayKey()
  const dates = Array.from({ length: daysInMonth(year, month) }, (_, i) => dateKey(year, month, i + 1))
  const openDates = dates.filter((date) => (date <= today ? isOpenDay(state, date) : !isOffDay(state, date)))
  return { total: openDates.length, elapsed: openDates.filter((date) => date <= today).length }
}

/** 하루 평균 테이블 회전율 (추정) */
export function tableTurnover(state: AppState, summary: PeriodSummary) {
  if (!summary.openDays) return 0
  const tables = Math.max(1, toNumber(state.settings.tables) || DEFAULT_TABLE_COUNT)
  return summary.hallCount / MENUS_PER_TABLE_VISIT / tables / summary.openDays
}

/** 객단가. 손님 수 기록이 없어 판매한 메뉴 수를 손님 수로 본다. */
export const averageOrderValue = (summary: PeriodSummary) => (summary.count ? summary.net / summary.count : 0)
