import { useRef, useState } from 'react'
import { track } from '@/shared/analytics'
import { toast } from '@/shared/toast'
import ConfirmButton from '../components/ConfirmButton'
import FieldError from '../components/FieldError'
import MoneyInput from '../components/MoneyInput'
import Sheet from '../components/Sheet'
import { FIXED_COST_NAMES } from '../data/templates'
import { findById, upsertById } from '../lib/collection'
import { monthAndDay, todayKey } from '../lib/date'
import { createId } from '../lib/format'
import { store, useStore } from '../state/store'
import { useUi } from '../state/ui'
import { useDraft } from '../state/useDraft'

export default function FixedCostSheet({ id }: { id?: string }) {
  const { close } = useUi()
  const saved = findById(useStore().fixed, id)
  const { draft, patch, isDirty } = useDraft(() => ({
    id: saved?.id ?? createId(),
    name: saved?.name ?? '',
    amount: saved ? String(saved.amount) : '',
    date: saved?.date ?? todayKey(),
  }))
  const [showErrors, setShowErrors] = useState(false)
  const amountFieldRef = useRef<HTMLLabelElement>(null)

  const name = draft.name.trim()
  const amount = Number(draft.amount)
  const isNameMissing = showErrors && !name
  const isAmountMissing = showErrors && amount <= 0

  const selectName = (selected: string) => {
    patch({ name: selected })
    amountFieldRef.current?.querySelector('input')?.focus()
  }

  const save = () => {
    if (!name || amount <= 0 || !draft.date) {
      setShowErrors(true)
      return
    }
    store.update((state) => upsertById(state.fixed, { ...draft, name, amount }))
    track('fixed_save')
    close()
    toast(`저장했어요. ${monthAndDay(draft.date).month}월 지출에 반영했어요.`)
  }

  const remove = () => {
    store.update((state) => {
      state.fixed = state.fixed.filter((cost) => cost.id !== draft.id)
    })
    close()
    toast('고정비를 삭제했어요.')
  }

  return (
    <Sheet
      title={saved ? '고정비 수정' : '고정비 추가'}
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
      <div className="field">
        <span>어떤 돈인가요?</span>
        <div className="row fx-chips">
          {FIXED_COST_NAMES.map((option) => (
            <button
              key={option}
              className="chip"
              aria-pressed={draft.name === option}
              onClick={() => selectName(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      <label className="field">
        <span className="sr">항목 이름</span>
        <input
          autoComplete="off"
          name="fx-name"
          className="inp"
          value={draft.name}
          placeholder="목록에 없으면 직접 입력"
          aria-invalid={isNameMissing}
          onChange={(event) => patch({ name: event.target.value })}
        />
        {isNameMissing && <FieldError>항목을 고르거나 입력해 주세요.</FieldError>}
      </label>
      <label className="field" ref={amountFieldRef}>
        <span>금액</span>
        <MoneyInput
          name="fx-amt"
          value={draft.amount}
          placeholder="1,500,000"
          aria-invalid={isAmountMissing}
          onChange={(digits) => patch({ amount: digits })}
        />
        {isAmountMissing && <FieldError>금액을 넣어 주세요.</FieldError>}
      </label>
      <label className="field">
        <span>낸 날짜</span>
        <input
          autoComplete="off"
          name="fx-date"
          className="inp num"
          type="date"
          value={draft.date}
          aria-invalid={showErrors && !draft.date}
          onChange={(event) => patch({ date: event.target.value })}
        />
      </label>
    </Sheet>
  )
}
