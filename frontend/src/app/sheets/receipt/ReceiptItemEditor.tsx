import { useState } from 'react'
import Icon from '../../components/Icon'
import { UNITS } from '../../data/templates'
import { classNames } from '../../lib/classNames'
import type { ReceiptItem } from '../../lib/receipt'
import { useStore } from '../../state/store'
import type { EditableField } from './ConfirmStep'
import PriceNote from './PriceNote'

interface Props {
  index: number
  item: ReceiptItem
  /** 고쳐야 저장할 수 있는 품목은 접을 수 없다. */
  isInvalid: boolean
  onChange: (field: EditableField, value: string) => void
  onRemove: () => void
  onCollapse: () => void
}

export default function ReceiptItemEditor({ index, item, isInvalid, onChange, onRemove, onCollapse }: Props) {
  const editedClass = (field: keyof ReceiptItem['original']) =>
    String(item[field]) !== String(item.original[field]) && 'edited'

  return (
    <div className={classNames('ocr', isInvalid && 'must')}>
      <div className="ocr-h">
        <b>{item.name || '새 품목'}</b>
        {!isInvalid && (
          <button className="link" onClick={onCollapse}>
            접기
          </button>
        )}
      </div>
      <div className="r1 two">
        <input
          autoComplete="off"
          name={`rc-n-${index}`}
          className={classNames('inp', editedClass('name'))}
          defaultValue={item.name}
          onBlur={(event) => onChange('name', event.target.value)}
          aria-label="품목"
        />
        <button className="x" onClick={onRemove} aria-label="품목 삭제">
          <Icon name="close" width={20} height={20} />
        </button>
      </div>
      <MatchPicker match={item.match} onPick={(match) => onChange('match', match)} />
      <div className="r2 cap" aria-hidden="true">
        <span>양</span>
        <span>단위</span>
        <span>금액 (원)</span>
      </div>
      <div className="r2">
        <input
          autoComplete="off"
          name={`rc-q-${index}`}
          className={classNames('inp num', editedClass('qty'))}
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          defaultValue={item.qty}
          onBlur={(event) => onChange('qty', event.target.value)}
          aria-label="양"
        />
        <select
          autoComplete="off"
          name={`rc-u-${index}`}
          className={classNames('inp', editedClass('unit'))}
          value={item.unit}
          onChange={(event) => onChange('unit', event.target.value)}
          aria-label="단위"
        >
          {UNITS.map((unit) => (
            <option key={unit}>{unit}</option>
          ))}
        </select>
        <input
          autoComplete="off"
          name={`rc-a-${index}`}
          className={classNames('inp num', editedClass('amount'))}
          type="number"
          inputMode="numeric"
          step="10"
          min="0"
          defaultValue={item.amount}
          onBlur={(event) => onChange('amount', event.target.value)}
          aria-label="금액(원)"
        />
      </div>
      <div className="hint num" style={{ margin: 0 }}>
        <PriceNote item={item} />
      </div>
    </div>
  )
}

/** 평소에는 어디에 반영되는지 한 줄만 보여 주고, '변경'을 눌렀을 때만 검색 목록을 연다. */
function MatchPicker({ match, onPick }: { match: string; onPick: (match: string) => void }) {
  const { ings: ingredients } = useStore()
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const matched = ingredients.find(({ id }) => id === match)
  const label = matched ? `${matched.name}에 반영` : match === 'skip' ? '저장 안 함' : '새 식자재로 추가'
  const found = ingredients.filter(({ name }) => name.includes(query.trim()))

  const pick = (next: string) => {
    onPick(next)
    setIsOpen(false)
    setQuery('')
  }

  return (
    <div className="rc-match">
      <div className="rc-match-now">
        <span>{label}</span>
        <button className="link" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? '닫기' : '변경'}
        </button>
      </div>
      {isOpen && (
        <>
          <input
            autoComplete="off"
            className="inp"
            value={query}
            placeholder="식자재 검색"
            aria-label="반영할 식자재 검색"
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul>
            <li>
              <button aria-pressed={match === 'new'} onClick={() => pick('new')}>
                새 식자재로 추가
              </button>
            </li>
            {found.map(({ id, name, unit }) => (
              <li key={id}>
                <button aria-pressed={match === id} onClick={() => pick(id)}>
                  {name}
                  <small>{unit}</small>
                </button>
              </li>
            ))}
            <li>
              <button aria-pressed={match === 'skip'} onClick={() => pick('skip')}>
                저장 안 함
              </button>
            </li>
          </ul>
        </>
      )}
    </div>
  )
}
