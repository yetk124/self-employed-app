import Icon from '../../components/Icon'
import { formatNumber, formatWon } from '../../lib/format'
import type { ReceiptItem } from '../../lib/receipt'
import PriceNote from './PriceNote'

/** 고칠 것이 없어 한 줄로 접어 둔 품목 */
export default function ReceiptItemRow({ item, onClick }: { item: ReceiptItem; onClick: () => void }) {
  return (
    <button className="rc-row" onClick={onClick}>
      <span>
        <b>{item.name}</b>
        <small className="num">
          {formatNumber(item.qty)}
          {item.unit} · <PriceNote item={item} />
        </small>
      </span>
      <b className="num">{formatWon(item.amount)}</b>
      <Icon name="chevronDown" />
    </button>
  )
}
