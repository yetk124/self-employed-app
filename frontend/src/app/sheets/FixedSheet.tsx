import { useState } from 'react'
import { track } from '@/shared/analytics'
import { toast } from '@/shared/toast'
import { ArmButton } from '../components/bits'
import MoneyInput from '../components/MoneyInput'
import Sheet from '../components/Sheet'
import { FIX_NAMES } from '../data/templates'
import { todayKey } from '../lib/date'
import { uid } from '../lib/format'
import { store, useStore } from '../state/store'
import { useUi } from '../state/ui'

/** 고정비 입력·수정. 서버: POST /api/fixed-costs · PUT /api/fixed-costs/{id} */
export default function FixedSheet({ id }: { id?: string }) {
  const S = useStore()
  const { close } = useUi()
  const f0 = S.fixed.find((x) => x.id === id)
  const [d, setD] = useState(() => ({
    id: f0?.id ?? uid(),
    name: f0?.name ?? '',
    amount: f0 ? String(f0.amount) : '',
    date: f0?.date ?? todayKey(),
  }))
  const [first] = useState(() => JSON.stringify(d))
  const [bad, setBad] = useState(false)

  const save = () => {
    const amt = +d.amount
    if (!d.name.trim() || !(amt > 0) || !d.date) return setBad(true)
    store.update((s) => {
      const x = { id: d.id, name: d.name.trim(), amount: amt, date: d.date }
      const i = s.fixed.findIndex((f) => f.id === d.id)
      if (i >= 0) s.fixed[i] = x
      else s.fixed.push(x)
    })
    track('fixed_save')
    close()
    toast(`저장했어요. ${+d.date.slice(5, 7)}월 지출에 반영했어요.`)
  }

  return (
    <Sheet
      title={f0 ? '고정비 수정' : '고정비 추가'}
      dirty={JSON.stringify(d) !== first}
      foot={
        <>
          {f0 && (
            <ArmButton
              className="btn danger"
              armed="한 번 더 누르면 삭제"
              onConfirm={() => {
                store.update((s) => {
                  s.fixed = s.fixed.filter((x) => x.id !== d.id)
                })
                close()
                toast('고정비를 삭제했어요.')
              }}
            >
              삭제
            </ArmButton>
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
          {FIX_NAMES.map((n) => (
            <button
              key={n}
              className="chip"
              aria-pressed={d.name === n}
              onClick={() => {
                setD({ ...d, name: n })
                document.querySelector<HTMLInputElement>('[name=fx-amt]')?.focus()
              }}
            >
              {n}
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
          value={d.name}
          placeholder="목록에 없으면 직접 입력"
          aria-invalid={bad && !d.name.trim()}
          onChange={(e) => setD({ ...d, name: e.target.value })}
        />
        {bad && !d.name.trim() && <small className="ferr bad">항목을 고르거나 입력해 주세요.</small>}
      </label>
      <label className="field">
        <span>금액</span>
        <MoneyInput
          name="fx-amt"
          value={d.amount}
          placeholder="1,500,000"
          aria-invalid={bad && !(+d.amount > 0)}
          onChange={(amount) => setD({ ...d, amount })}
        />
        {bad && !(+d.amount > 0) && <small className="ferr bad">금액을 넣어 주세요.</small>}
      </label>
      <label className="field">
        <span>낸 날짜</span>
        <input
          autoComplete="off"
          name="fx-date"
          className="inp num"
          type="date"
          value={d.date}
          aria-invalid={bad && !d.date}
          onChange={(e) => setD({ ...d, date: e.target.value })}
        />
      </label>
    </Sheet>
  )
}
