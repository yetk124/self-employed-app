import { useState } from 'react'
import { now, parseDateKey } from '../lib/date'

/** 월 단위 화면에서 보고 있는 달. initialDate 가 없으면 이번 달로 시작한다. */
export function useMonth(initialDate?: string | null) {
  const [first, setFirst] = useState(() => {
    const date = initialDate ? parseDateKey(initialDate) : now()
    return new Date(date.getFullYear(), date.getMonth(), 1)
  })
  const today = now()
  const year = first.getFullYear()
  const month = first.getMonth()
  const previous = new Date(year, month - 1, 1)
  return {
    year,
    /** 0부터 시작 */
    month,
    /** 화면 표시용 월 (1부터) */
    monthLabel: `${month + 1}월`,
    previous: { year: previous.getFullYear(), month: previous.getMonth() },
    isCurrent: year === today.getFullYear() && month === today.getMonth(),
    isFuture: first > today,
    move: (months: number) => setFirst(new Date(year, month + months, 1)),
  }
}
