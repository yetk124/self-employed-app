import { monthAndDay } from '../lib/date'
import { formatWon } from '../lib/format'
import type { Transaction, TransactionKind } from '../lib/insights'
import { useUi } from '../state/ui'
import Icon, { type IconName } from './Icon'

const KINDS: Record<TransactionKind, { label: string; icon: IconName }> = {
  sale: { label: '매출', icon: 'bag' },
  buy: { label: '매입', icon: 'cart' },
  fix: { label: '고정비', icon: 'bill' },
}

export default function TransactionRow({ transaction }: { transaction: Transaction }) {
  const { open, go, setSelectedDate } = useUi()
  const { kind, id, date, time, title, detail, amount } = transaction
  const { label, icon } = KINDS[kind]
  const { month, day } = monthAndDay(date)

  const showDetail = () => {
    if (kind === 'sale') {
      setSelectedDate(date)
      go(`/ledger?d=${date}`)
    } else if (kind === 'fix') open({ kind: 'fixedCost', id })
    else if (id) open({ kind: 'receiptDetail', id })
  }

  return (
    <button className="rd-row" onClick={showDetail}>
      <span className={kind === 'sale' ? 'rd-ico coral' : 'rd-ico'}>
        <Icon name={icon} />
      </span>
      <span className="grow">
        <span className="t">{title}</span>
        <span className="s num">
          {month}. {day}.{time && ` ${time}`} · {label}
          {detail && ` · ${detail}`}
        </span>
      </span>
      {kind === 'buy' ? (
        <span className="v muted num" title="식자재 단가에만 반영돼요. 지출에는 원가로 이미 들어가 있어요.">
          {formatWon(Math.abs(amount))}
        </span>
      ) : (
        <span className="v num">
          {amount > 0 ? '+' : '−'}
          {formatWon(Math.abs(amount))}
        </span>
      )}
    </button>
  )
}
