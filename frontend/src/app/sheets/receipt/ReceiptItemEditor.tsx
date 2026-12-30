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
  const { ings: ingredients } = useStore()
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
      <div className="r1">
        <input
          autoComplete="off"
          name={`rc-n-${index}`}
          className={classNames('inp', editedClass('name'))}
          defaultValue={item.name}
          onBlur={(event) => onChange('name', event.target.value)}
          aria-label="품목"
        />
        <select
          autoComplete="off"
          name={`rc-m-${index}`}
          className="inp"
          value={item.match}
          onChange={(event) => onChange('match', event.target.value)}
          aria-label="반영할 식자재"
        >
          <option value="new">새 식자재</option>
          {ingredients.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}에 반영
            </option>
          ))}
          <option value="skip">저장 안 함</option>
        </select>
        <button className="x" onClick={onRemove} aria-label="품목 삭제">
          <Icon name="close" width={20} height={20} />
        </button>
      </div>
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
