import { useState } from 'react'
import { toast } from '@/shared/toast'
import ConfirmButton from '../components/ConfirmButton'
import FieldError from '../components/FieldError'
import MoneyInput from '../components/MoneyInput'
import PhotoField from '../components/PhotoField'
import Sheet from '../components/Sheet'
import { UNITS } from '../data/templates'
import { addHistory, HISTORY_START, ingredientHistory, menuCost, unitPrice } from '../lib/calc'
import { findById, upsertById } from '../lib/collection'
import { todayKey } from '../lib/date'
import { createId, formatUnitPrice } from '../lib/format'
import { store, useStore } from '../state/store'
import { useUi } from '../state/ui'
import { useDraft } from '../state/useDraft'
import type { AppState, Ingredient, Unit } from '../types'

const UNIT_HINTS: Partial<Record<Unit, string>> = {
  g: '1kg은 1000g으로 넣어 주세요.',
  ml: '1L는 1000ml로 넣어 주세요.',
}

/** 단가를 바꾸면 오늘 날짜로 이력을 추가해 지난 장부는 이전 단가를 유지한다. */
function nextHistory(saved: Ingredient | undefined, buyPrice: number, buyQty: number) {
  if (!saved) return [{ from: HISTORY_START, buyPrice, buyQty }]
  const history = ingredientHistory(saved)
  const isPriceChanged = buyPrice !== saved.buyPrice || buyQty !== saved.buyQty
  if (isPriceChanged) addHistory(history, { from: todayKey(), buyPrice, buyQty })
  return history
}

/** 예: ['김치찌개 +120원', '제육볶음 -80원'] */
function describeCostChanges(before: AppState, after: AppState) {
  return after.menus
    .map((menu) => ({ menu, before: menuCost(before, menu), after: menuCost(after, menu) }))
    .filter((cost) => Math.round(cost.before) !== Math.round(cost.after))
    .map((cost) => {
      const change = Math.round(cost.after - cost.before)
      return `${cost.menu.name} ${cost.after > cost.before ? '+' : ''}${change}원`
    })
}

export default function IngredientSheet({ id }: { id?: string }) {
  const state = useStore()
  const { close } = useUi()
  const saved = findById(state.ings, id)
  const { draft, patch, isDirty } = useDraft(() => ({
    id: saved?.id ?? createId(),
    name: saved?.name ?? '',
    unit: saved?.unit ?? ('g' as Unit),
    buyPrice: saved ? String(saved.buyPrice) : '',
    buyQty: saved ? String(saved.buyQty) : '',
    img: saved?.img,
  }))
  const [showErrors, setShowErrors] = useState(false)

  const name = draft.name.trim()
  const buyPrice = Number(draft.buyPrice)
  const buyQty = Number(draft.buyQty)
  const pricePerUnit = unitPrice({ buyPrice, buyQty })
  const menusUsing = state.menus.filter((menu) => menu.items.some((item) => item.ing === draft.id))
  const isNameMissing = showErrors && !name
  const isPriceMissing = showErrors && buyPrice <= 0
  const isQtyMissing = showErrors && buyQty <= 0

  const save = () => {
    if (!name || buyPrice <= 0 || buyQty <= 0) {
      setShowErrors(true)
      return
    }
    const ingredient: Ingredient = { ...draft, name, buyPrice, buyQty, hist: nextHistory(saved, buyPrice, buyQty) }
    store.update((next) => upsertById(next.ings, ingredient))
    close()
    const costChanges = saved ? describeCostChanges(state, store.get()) : []
    toast(costChanges.length ? `원가가 바뀐 메뉴: ${costChanges.join(', ')}` : '저장했어요.')
  }

  const remove = () => {
    if (menusUsing.length) {
      toast('메뉴 레시피에서 먼저 빼 주세요.')
      return
    }
    store.update((next) => {
      next.ings = next.ings.filter((ingredient) => ingredient.id !== draft.id)
    })
    close()
    toast('식자재를 삭제했어요.')
  }

  return (
    <Sheet
      title={saved ? '식자재 수정' : '식자재 추가'}
      dirty={isDirty}
      foot={
        <>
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
        <span>이름</span>
        <input
          autoComplete="off"
          name="g-name"
          className="inp"
          value={draft.name}
          placeholder="예: 돼지고기 앞다리"
          aria-invalid={isNameMissing}
          onChange={(event) => patch({ name: event.target.value })}
        />
        {isNameMissing && <FieldError>식자재 이름을 넣어 주세요.</FieldError>}
      </label>
      <label className="field">
        <span>한 번 살 때 낸 돈</span>
        <MoneyInput
          name="g-price"
          value={draft.buyPrice}
          placeholder="13,000"
          aria-invalid={isPriceMissing}
          onChange={(digits) => patch({ buyPrice: digits })}
        />
        {isPriceMissing && <FieldError>낸 돈을 넣어 주세요.</FieldError>}
      </label>
      <div className="field">
        <span>그때 산 양</span>
        <div className="qty-unit">
          <input
            autoComplete="off"
            name="g-qty"
            className="inp num"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={draft.buyQty}
            placeholder="1000"
            aria-label="산 양"
            aria-invalid={isQtyMissing}
            onChange={(event) => patch({ buyQty: event.target.value })}
          />
          <select
            autoComplete="off"
            name="g-unit"
            className="inp"
            value={draft.unit}
            aria-label="단위"
            onChange={(event) => patch({ unit: event.target.value as Unit })}
          >
            {UNITS.map((unit) => (
              <option key={unit}>{unit}</option>
            ))}
          </select>
        </div>
        {isQtyMissing && <FieldError>산 양을 넣어 주세요.</FieldError>}
        {!isQtyMissing && UNIT_HINTS[draft.unit] && <small className="hint">{UNIT_HINTS[draft.unit]}</small>}
      </div>
      {pricePerUnit > 0 && (
        <p className="calc-line num">
          1{draft.unit}에 <b>{formatUnitPrice(pricePerUnit)}원</b>이에요
        </p>
      )}
      {menusUsing.length > 0 && (
        <div className="field">
          <span>이 재료를 쓰는 메뉴</span>
          <div className="margins">
            {menusUsing.map((menu) => (
              <span key={menu.id}>
                <b>{menu.name}</b>
              </span>
            ))}
          </div>
        </div>
      )}
      <PhotoField label="식자재" image={draft.img} onChange={(img) => patch({ img })} />
    </Sheet>
  )
}
