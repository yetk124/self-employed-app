export const pad = (value: number | string) => String(value).padStart(2, '0')

const withCommas = (value: number) => Math.round(value).toLocaleString('ko-KR')

/** 9,000원 */
export const formatWon = (amount: number) => `${withCommas(amount)}원`

/** 만원 단위 숫자: 38.2만 원 → 38, 1.25만 원 → 1.3, 음수는 − 로 표시 */
export function formatManwon(amount: number) {
  const value = Math.abs(amount) / 10_000
  const text = value >= 10 ? withCommas(value) : value.toFixed(1).replace(/\.0$/, '')
  return amount < 0 ? `−${text}` : text
}

/** 좁은 칸에 쓰는 금액: 5,000 / 3.5만 / 38만 */
export function formatCompact(amount: number) {
  if (amount < 10_000) return withCommas(amount)
  return `${(amount / 10_000).toFixed(amount >= 100_000 ? 0 : 1).replace(/\.0$/, '')}만`
}

/** 단위당 가격: 1.5 / 1,500 */
export const formatUnitPrice = (price: number) => (price < 10 ? price.toFixed(2).replace(/0$/, '') : withCommas(price))

export const createId = () => Math.random().toString(36).slice(2, 9)

/** 쉼표만 넣은 숫자: 1,500 */
export const formatNumber = (value: number) => value.toLocaleString('ko-KR')

/** 부호를 붙인 금액: +9,000원 / −9,000원 */
export const formatSignedWon = (amount: number) => `${amount >= 0 ? '+' : '−'}${formatWon(Math.abs(amount))}`
