import type { Period, PeriodRange, PeriodSummary } from '../../lib/calc'
import { shiftDateKey, todayKey } from '../../lib/date'

export type MetricsPeriod = Period | 'custom'

export interface PeriodComparison extends PeriodRange {
  period: MetricsPeriod
  current: PeriodSummary
  previous: PeriodSummary
  /** 그래프의 가로축 날짜. 하루만 고르면 추세가 보이지 않으므로 최근 7일을 쓴다. */
  trend: string[]
  previousTrend: string[]
}

const WEEK = 7

export function trendDates(period: MetricsPeriod, { dates, previousDates }: PeriodRange) {
  const lastWeek = Array.from({ length: WEEK }, (_, i) => shiftDateKey(todayKey(), i - WEEK + 1))
  const trend = dates.length > 1 ? dates : lastWeek
  if (period === 'month') return { trend, previousTrend: previousDates.slice(0, trend.length) }
  const offset = period === 'custom' ? trend.length : WEEK
  return { trend, previousTrend: trend.map((date) => shiftDateKey(date, -offset)) }
}

/** 이전 기간에만 고정비를 입력하지 않아 이익을 비교할 수 없는 상태 */
export const isFixedCostMissing = ({ current, previous }: PeriodComparison) =>
  previous.net > 0 && !previous.fixedCost && current.fixedCost > 0
