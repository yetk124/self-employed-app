import { pad } from './format'

export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
/** 월요일부터 시작하는 요일 번호 */
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

/** 날짜 키(YYYY-MM-DD). month 는 Date 와 같이 0부터 시작한다. */
export const dateKey = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`
export const toDateKey = (date: Date) => dateKey(date.getFullYear(), date.getMonth(), date.getDate())
export const now = () => new Date()
export const todayKey = () => toDateKey(now())

export function parseDateKey(key: string) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** 화면 표시용 월(1부터)과 일 */
export function monthAndDay(key: string) {
  const [, month, day] = key.split('-').map(Number)
  return { month, day }
}

export const shiftDateKey = (key: string, days: number) => toDateKey(addDays(parseDateKey(key), days))

export const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate()

export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

export const startOfToday = () => addDays(now(), 0)

/** 월요일을 한 주의 시작으로 본다. */
export const startOfWeek = (date: Date) => addDays(date, -((date.getDay() + 6) % 7))

export function weekDates(date: Date) {
  const monday = startOfWeek(date)
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

/** start 부터 end 까지(양 끝 포함)의 날짜 키 */
export function dateKeysBetween(start: Date, end: Date) {
  const keys: string[] = []
  for (let date = start; date <= end; date = addDays(date, 1)) keys.push(toDateKey(date))
  return keys
}

export const weekdayOf = (key: string) => parseDateKey(key).getDay()

/** 11월 9일 (월) */
export const formatDay = (key: string) =>
  new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(parseDateKey(key))

/** HH:MM */
export const formatTime = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`
