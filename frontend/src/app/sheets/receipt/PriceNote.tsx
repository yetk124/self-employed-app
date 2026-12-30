import { findIngredient, unitPrice } from '../../lib/calc'
import { formatUnitPrice } from '../../lib/format'
import type { ReceiptItem } from '../../lib/receipt'
import { percentChange, signed } from './percent'
import { useStore } from '../../state/store'

/** 품목을 저장하면 단가가 어떻게 되는지 알려 주는 한 줄 */
export default function PriceNote({ item }: { item: ReceiptItem }) {
  const ingredient = findIngredient(useStore(), item.match)
  const price = item.qty > 0 ? item.amount / item.qty : 0
  if (item.match === 'skip') return '저장하지 않아요'
  if (!ingredient) return `새 식자재로 추가 · 1${item.unit}당 ${formatUnitPrice(price)}원`
  if (ingredient.unit !== item.unit) {
    return (
      <span className="warn-t">
        단위가 달라요. {ingredient.name}은(는) {ingredient.unit} 기준이에요.
      </span>
    )
  }
  const currentPrice = unitPrice(ingredient)
  const change = percentChange(currentPrice, price)
  return (
    <>
      1{item.unit}당 {formatUnitPrice(price)}원 · 지금 {formatUnitPrice(currentPrice)}원{' '}
      <b className={change > 0 ? 'warn-t' : ''}>{signed(change)}%</b>
    </>
  )
}
