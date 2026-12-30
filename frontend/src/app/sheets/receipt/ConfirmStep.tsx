import { useState } from 'react'
import Icon from '../../components/Icon'
import { findIngredient } from '../../lib/calc'
import { classNames } from '../../lib/classNames'
import { formatWon } from '../../lib/format'
import type { ReceiptItem } from '../../lib/receipt'
import { useStore } from '../../state/store'
import type { AppState } from '../../types'
import ReceiptItemEditor from './ReceiptItemEditor'
import ReceiptItemRow from './ReceiptItemRow'
import type { ReceiptMeta } from './receiptPayload'

export type EditableField = 'name' | 'qty' | 'unit' | 'amount' | 'match'

interface Props {
  image: string
  meta: ReceiptMeta
  items: ReceiptItem[]
  isRuleBased: boolean
  onChangeMeta: (changes: Partial<Pick<ReceiptMeta, 'date' | 'store'>>) => void
  onChangeItem: (key: string, field: EditableField, value: string) => void
  onRemoveItem: (key: string) => void
  onAddItem: () => void
}

/** 빈 칸이 있거나 단위가 맞지 않아 그대로는 저장할 수 없는 품목 */
function needsFix(state: AppState, item: ReceiptItem) {
  if (item.match === 'skip') return false
  if (!item.name || item.qty <= 0 || item.amount <= 0) return true
  const ingredient = findIngredient(state, item.match)
  return !!ingredient && ingredient.unit !== item.unit
}

export default function ConfirmStep({
  image,
  meta,
  items,
  isRuleBased,
  onChangeMeta,
  onChangeItem,
  onRemoveItem,
  onAddItem,
}: Props) {
  const state = useStore()
  const [expandedKeys, setExpandedKeys] = useState<string[]>([])
  const fixCount = items.filter((item) => needsFix(state, item)).length

  const toggle = (key: string) =>
    setExpandedKeys((keys) => (keys.includes(key) ? keys.filter((other) => other !== key) : [...keys, key]))

  const change = (key: string, field: EditableField, value: string) => {
    // 고치던 품목은 다른 칸도 이어서 고칠 수 있게 펼친 채로 둔다
    setExpandedKeys((keys) => (keys.includes(key) ? keys : [...keys, key]))
    onChangeItem(key, field, value)
  }

  return (
    <>
      {image && <img className="prev" src={image} alt="영수증 미리보기" />}
      <div className="grid2">
        <label className="field">
          <span>구매일</span>
          <input
            autoComplete="off"
            name="rc-date"
            className="inp num"
            type="date"
            value={meta.date}
            onChange={(event) => onChangeMeta({ date: event.target.value })}
          />
        </label>
        <label className="field">
          <span>구매처</span>
          <input
            autoComplete="off"
            name="rc-store"
            className="inp"
            value={meta.store}
            onChange={(event) => onChangeMeta({ store: event.target.value })}
          />
        </label>
      </div>
      {isRuleBased && items.length > 0 && (
        <p className="banner">
          이번에는 AI 없이 읽어서 틀린 곳이 많을 수 있어요. 양과 금액을 영수증과 꼭 비교해 주세요.
        </p>
      )}
      {items.length > 0 ? (
        <p className={classNames('rc-lead', fixCount > 0 && 'warn')}>
          {fixCount
            ? `${items.length}개 중 ${fixCount}개만 확인해 주세요.`
            : `${items.length}개를 읽었어요. 틀린 것만 눌러서 고치세요.`}
        </p>
      ) : (
        <div className="empty">읽어 온 품목이 없어요. 다시 찍거나 글자로 붙여넣어 보세요.</div>
      )}
      {items.map((item, index) => {
        const isInvalid = needsFix(state, item)
        if (!isInvalid && !expandedKeys.includes(item.key))
          return <ReceiptItemRow key={item.key} item={item} onClick={() => toggle(item.key)} />
        return (
          <ReceiptItemEditor
            key={item.key}
            index={index}
            item={item}
            isInvalid={isInvalid}
            onChange={(field, value) => change(item.key, field, value)}
            onRemove={() => onRemoveItem(item.key)}
            onCollapse={() => toggle(item.key)}
          />
        )
      })}
      <button className="add-line" onClick={onAddItem}>
        <Icon name="plus" />
        빠진 품목 추가
      </button>
      <ReceiptTotals items={items} receiptTotal={meta.total} />
    </>
  )
}

function ReceiptTotals({ items, receiptTotal }: { items: ReceiptItem[]; receiptTotal: number }) {
  const sumAmount = (list: ReceiptItem[]) => list.reduce((sum, item) => sum + item.amount, 0)
  const itemTotal = sumAmount(items)
  const appliedTotal = sumAmount(items.filter((item) => item.match !== 'skip'))
  const difference = receiptTotal - itemTotal
  return (
    <div className="summary num">
      <div className="line">
        <span>품목 합계</span>
        <b>{formatWon(itemTotal)}</b>
      </div>
      {receiptTotal > 0 && (
        <div className="line">
          <span>영수증 합계</span>
          <b className={difference ? 'warn-t' : ''}>
            {formatWon(receiptTotal)}
            {difference ? ` · 차이 ${formatWon(difference)}` : ' · 일치'}
          </b>
        </div>
      )}
      <div className="line">
        <span>단가에 반영할 금액</span>
        <b>{formatWon(appliedTotal)}</b>
      </div>
    </div>
  )
}
