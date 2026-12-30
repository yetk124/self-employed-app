import Sheet from '../components/Sheet'
import { findById } from '../lib/collection'
import { formatTime, monthAndDay } from '../lib/date'
import { formatWon } from '../lib/format'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'

export default function ReceiptDetailSheet({ id }: { id: string }) {
  const receipt = findById(useStore().receipts, id)
  const { go } = useUi()
  if (!receipt) return null
  const { month, day } = monthAndDay(receipt.date)

  return (
    <Sheet
      title={receipt.store || '매입 영수증'}
      foot={
        <button className="btn" style={{ flex: 1 }} onClick={() => go('/manage?tab=ing')}>
          식자재 보기
        </button>
      }
    >
      <div className="rc3">
        <dl className="rc3-rows num">
          <div>
            <dt>날짜</dt>
            <dd>
              {month}월 {day}일{receipt.savedAt && ` ${formatTime(new Date(receipt.savedAt))}`}
            </dd>
          </div>
          <div>
            <dt>단가를 바꾼 식자재</dt>
            <dd>{receipt.count || 0}개</dd>
          </div>
        </dl>
        <div className="rc3-total">
          <span>영수증 합계</span>
          <b className="num">{formatWon(receipt.total || 0)}</b>
        </div>
      </div>
      {receipt.items?.length ? (
        <ul className="list" style={{ marginTop: 12 }}>
          {receipt.items.map((item, index) => (
            <li key={index} className="li">
              <div className="grow">
                <div className="t">{item.name}</div>
                <div className="s num">{item.qty > 0 && `${item.qty}${item.unit}`}</div>
              </div>
              <b className="num">{formatWon(item.amount)}</b>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint" style={{ marginTop: 12 }}>
          이 영수증은 품목 상세가 저장되지 않았어요. 앞으로 저장하는 영수증부터 품목이 보여요.
        </p>
      )}
      <p className="hint" style={{ marginTop: 12 }}>
        매입 금액은 지출에 따로 더하지 않아요. 식자재 단가를 바꾸는 데 쓰이고, 팔린 메뉴의 원가로 지출에 들어가요.
      </p>
    </Sheet>
  )
}
