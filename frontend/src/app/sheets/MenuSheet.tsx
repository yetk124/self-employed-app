import { useState } from 'react'
import { toast } from '@/shared/toast'
import ConfirmButton from '../components/ConfirmButton'
import FieldError from '../components/FieldError'
import Icon from '../components/Icon'
import MoneyInput from '../components/MoneyInput'
import PhotoField from '../components/PhotoField'
import Sheet from '../components/Sheet'
import {
  addHistory,
  channelMargin,
  findIngredient,
  HIGH_COST_RATE,
  HISTORY_START,
  menuCost,
  menuHistory,
} from '../lib/calc'
import { findById, upsertById } from '../lib/collection'
import { todayKey } from '../lib/date'
import { createId, formatWon } from '../lib/format'
import { markMenuChecked } from '../lib/starter'
import { store, useStore } from '../state/store'
import { useUi } from '../state/ui'
import { useDraft } from '../state/useDraft'
import type { Menu, RecipeItem } from '../types'

/** 입력 중인 양은 빈 문자열이나 소수점까지만 친 값일 수 있어 문자열로 둔다. */
interface RecipeDraft {
  ing: string
  qty: string
}

/** 판매가나 레시피를 바꾸면 오늘 날짜로 이력을 추가해 지난 매출은 이전 값을 유지한다. */
function nextHistory(saved: Menu | undefined, price: number, items: RecipeItem[]) {
  if (!saved) return [{ from: HISTORY_START, price, items }]
  const history = menuHistory(saved)
  const isChanged = price !== saved.price || JSON.stringify(items) !== JSON.stringify(saved.items)
  if (isChanged) addHistory(history, { from: todayKey(), price, items })
  return history
}

export default function MenuSheet({ id }: { id?: string }) {
  const state = useStore()
  const { close } = useUi()
  const saved = findById(state.menus, id)
  const emptyRow = (): RecipeDraft => ({ ing: state.ings[0].id, qty: '' })
  const { draft, patch, isDirty } = useDraft(() => ({
    id: saved?.id ?? createId(),
    name: saved?.name ?? '',
    price: saved ? String(saved.price) : '',
    recipe: saved
      ? saved.items.map(({ ing, qty }): RecipeDraft => ({ ing, qty: String(qty) }))
      : state.ings.length
        ? [emptyRow()]
        : [],
    img: saved?.img,
  }))
  const [showErrors, setShowErrors] = useState(false)

  const name = draft.name.trim()
  const price = Number(draft.price)
  const items = draft.recipe.map(({ ing, qty }) => ({ ing, qty: Number(qty) })).filter((item) => item.qty > 0)
  const isNameMissing = showErrors && !name
  const isPriceMissing = showErrors && !price

  const save = () => {
    if (!name || !price) {
      setShowErrors(true)
      return
    }
    const menu: Menu = { id: draft.id, name, price, items, img: draft.img, hist: nextHistory(saved, price, items) }
    store.update((next) => upsertById(next.menus, menu))
    markMenuChecked()
    close()
    const costRate = menuCost(state, menu) / price
    toast(costRate >= HIGH_COST_RATE ? `저장했어요. 원가율 ${Math.round(costRate * 100)}%로 높아요.` : '저장했어요.')
  }

  const remove = () => {
    store.update((next) => {
      next.menus = next.menus.filter((menu) => menu.id !== draft.id)
    })
    close()
    toast('메뉴를 삭제했어요.')
  }

  return (
    <Sheet
      title={saved ? '메뉴 수정' : '메뉴 추가'}
      dirty={isDirty}
      foot={
        <>
          {price > 0 && <MarginSummary price={price} items={items} />}
          {saved && (
            <ConfirmButton className="btn danger" confirmLabel="한 번 더 누르면 삭제" onConfirm={remove}>
              삭제
            </ConfirmButton>
          )}
          <button className="btn primary" style={{ flex: 1 }} onClick={save}>
            저장
          </button>
        </>
      }
    >
      <label className="field">
        <span>메뉴 이름</span>
        <input
          autoComplete="off"
          name="m-name"
          className="inp"
          value={draft.name}
          placeholder="예: 김치찌개"
          aria-invalid={isNameMissing}
          onChange={(event) => patch({ name: event.target.value })}
        />
        {isNameMissing && <FieldError>메뉴 이름을 넣어 주세요.</FieldError>}
      </label>
      <label className="field">
        <span>판매가</span>
        <MoneyInput
          name="m-price"
          value={draft.price}
          placeholder="9,000"
          aria-invalid={isPriceMissing}
          onChange={(digits) => patch({ price: digits })}
        />
        {isPriceMissing && <FieldError>판매가를 넣어 주세요.</FieldError>}
      </label>
      <div className="field">
        <span>1인분에 들어가는 재료 (나중에 넣어도 돼요)</span>
        {draft.recipe.map((row, index) => (
          <RecipeRow
            key={index}
            index={index}
            row={row}
            onChange={(changes) =>
              patch({ recipe: draft.recipe.map((item, i) => (i === index ? { ...item, ...changes } : item)) })
            }
            onRemove={() => patch({ recipe: draft.recipe.filter((_, i) => i !== index) })}
          />
        ))}
        {state.ings.length ? (
          <button className="add-line" onClick={() => patch({ recipe: [...draft.recipe, emptyRow()] })}>
            <Icon name="plus" />
            재료 추가
          </button>
        ) : (
          <small className="hint">관리 → 식자재에서 재료를 넣으면 여기서 고를 수 있어요.</small>
        )}
      </div>
      <PhotoField label="메뉴" image={draft.img} onChange={(img) => patch({ img })} />
    </Sheet>
  )
}

function MarginSummary({ price, items }: { price: number; items: RecipeItem[] }) {
  const state = useStore()
  const cost = menuCost(state, { items })
  const costRate = cost / price
  const [channel] = state.channels
  return (
    <div className="foot-sum num">
      <span>
        원가 {formatWon(cost)} ·{' '}
        <b className={costRate >= HIGH_COST_RATE ? 'hot' : ''}>{(costRate * 100).toFixed(1)}%</b>
      </span>
      <span>
        {channel.name} 1개 팔면 <b>{formatWon(channelMargin(state, { price, items }, channel))}</b>
      </span>
    </div>
  )
}

interface RecipeRowProps {
  index: number
  row: RecipeDraft
  onChange: (changes: Partial<RecipeDraft>) => void
  onRemove: () => void
}

function RecipeRow({ index, row, onChange, onRemove }: RecipeRowProps) {
  const state = useStore()
  return (
    <div className="recipe">
      <select
        autoComplete="off"
        name={`r-ing-${index}`}
        className="inp"
        value={row.ing}
        onChange={(event) => onChange({ ing: event.target.value })}
        aria-label="식자재"
      >
        {state.ings.map((ingredient) => (
          <option key={ingredient.id} value={ingredient.id}>
            {ingredient.name}
          </option>
        ))}
      </select>
      <input
        autoComplete="off"
        name={`r-qty-${index}`}
        className="inp num"
        type="number"
        inputMode="decimal"
        min="0"
        step="any"
        value={row.qty}
        placeholder="양"
        onChange={(event) => onChange({ qty: event.target.value })}
        aria-label="양"
      />
      <div className="row" style={{ flexWrap: 'nowrap', gap: 0 }}>
        <span className="u num">{findIngredient(state, row.ing)?.unit}</span>
        <button className="x" onClick={onRemove} aria-label="재료 삭제">
          <Icon name="close" width={20} height={20} />
        </button>
      </div>
    </div>
  )
}
