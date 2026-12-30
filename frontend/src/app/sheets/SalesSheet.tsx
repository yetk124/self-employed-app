import { useState } from 'react'
import { toast } from '@/shared/toast'
import Icon from '../components/Icon'
import MoneyInput from '../components/MoneyInput'
import { RdThumb } from '../components/rd'
import Sheet from '../components/Sheet'
import { dayStats, menuAt } from '../lib/calc'
import { addD, dk, fmtDay, now, todayKey } from '../lib/date'
import { won } from '../lib/format'
import { store, useStore } from '../state/store'
import { useUi } from '../state/ui'
import type { AppState } from '../types'

const dayOf = (key: string, n: number) => dk(addD(new Date(key + 'T00:00:00'), n))

/** sel 앞 2주 안에서 판매가 있는 가장 가까운 날 */
function lastSaleDay(S: AppState, sel: string) {
  for (let b = 1; b <= 14; b++) {
    const k = dayOf(sel, -b)
    if (dayStats(S, k).cnt) return k
  }
  return null
}

/**
 * 하루 판매 입력: 개수를 직접 치거나 − / + 로 입력, 할인·환불.
 * 바꾸는 즉시 기기에 저장되고, 로그인돼 있으면 서버로도 올라가요.
 */
export default function SalesSheet() {
  const S = useStore()
  const { sel, setSel, ch: chSel, setCh, close, nudgeLogin, open } = useUi()
  const ch = S.channels.some((c) => c.id === chSel) ? chSel : S.channels[0]?.id
  const today = todayKey()
  const day = S.sales[sel] ?? {}
  const adj = S.adj[sel] ?? { disc: 0, ref: 0 }
  const st = dayStats(S, sel)
  const [adjOpen, setAdjOpen] = useState(false)
  const [filled, setFilled] = useState('')
  const showAdj = adjOpen || adj.disc > 0 || adj.ref > 0
  const prev = st.cnt ? null : lastSaleDay(S, sel)
  const when = sel === today ? '오늘' : sel === dk(addD(now(), -1)) ? '어제' : ''

  const setCnt = (mid: string, n: number) =>
    store.update((s) => {
      const d = (s.sales[sel] ??= {}),
        m = (d[mid] ??= {})
      m[ch] = Math.min(9999, Math.max(0, n))
    })
  const setAdj = (k: 'disc' | 'ref', v: string) =>
    store.update((s) => {
      const a = (s.adj[sel] ??= { disc: 0, ref: 0 })
      a[k] = +v || 0
      if (!a.disc && !a.ref) delete s.adj[sel]
    })
  const copyFrom = (key: string) => {
    store.update((s) => {
      s.sales[sel] = structuredClone(s.sales[key])
    })
    setFilled(sel)
  }
  const undoCopy = () => {
    store.update((s) => {
      s.sales[sel] = {}
    })
    setFilled('')
  }
  const done = () => {
    if (!st.cnt) return close()
    toast(`저장했어요. ${when || fmtDay(sel)} ${won(st.profit)} 남았어요.`)
    nudgeLogin()
  }

  if (!S.menus.length)
    return (
      <Sheet
        title="판매 입력"
        foot={
          <button className="btn primary block" onClick={() => open({ kind: 'menu' })}>
            첫 메뉴 추가하기
          </button>
        }
      >
        <div className="rd-blank">
          <img src="/img/mascot.webp" width="96" height="120" alt="" />
          <b>메뉴를 먼저 하나 추가해 주세요</b>
          <p>이름과 가격만 넣으면 바로 판매를 입력할 수 있어요.</p>
        </div>
      </Sheet>
    )

  return (
    <Sheet
      title="판매 입력"
      foot={
        <>
          <div className="sl-sum num">
            <span>
              {st.cnt}개 · 매출 {won(st.rev)}
            </span>
            <b className={st.profit < 0 ? 'loss' : ''}>{won(st.profit)} 남음</b>
          </div>
          <button className="btn primary" onClick={done}>
            {st.cnt ? '입력 완료' : '닫기'}
          </button>
        </>
      }
    >
      <div className="sl-date">
        <button onClick={() => setSel(dayOf(sel, -1))} aria-label="하루 전">
          <Icon name="l" />
        </button>
        <span className="num">
          {fmtDay(sel)}
          {when && <em>{when}</em>}
        </span>
        <button onClick={() => setSel(dayOf(sel, 1))} disabled={sel >= today} aria-label="하루 뒤">
          <Icon name="r" />
        </button>
      </div>
      <div className="sl-ch">
        <div
          className="seg2"
          role="tablist"
          aria-label="판매 채널"
          style={{ gridTemplateColumns: `repeat(${S.channels.length},1fr)` }}
        >
          {S.channels.map((c) => {
            const n = Object.values(day).reduce((a, x) => a + (+x[c.id] || 0), 0)
            return (
              <button key={c.id} role="tab" aria-selected={ch === c.id} onClick={() => setCh(c.id)}>
                {c.name}
                <span className="num">{n}</span>
              </button>
            )
          })}
        </div>
      </div>
      {prev && (
        <button className="sl-copy" onClick={() => copyFrom(prev)}>
          <span>
            <b>{fmtDay(prev)}과 똑같이 채우기</b>
            <small className="num">{dayStats(S, prev).cnt}개를 불러온 뒤 다른 것만 고치면 돼요</small>
          </span>
          <Icon name="chev" />
        </button>
      )}
      {filled === sel && st.cnt > 0 && (
        <div className="sl-copy done" role="status">
          <span>지난 판매를 불러왔어요. 다른 것만 고쳐 주세요.</span>
          <button className="link" onClick={undoCopy}>
            되돌리기
          </button>
        </div>
      )}
      <ul className="list sl-list">
        {S.menus.map((mn) => {
          const n = (day[mn.id] ?? {})[ch] || 0
          return (
            <li key={mn.id} className={'li' + (n ? ' on' : '')}>
              <RdThumb src={mn.img} menu takeout={ch === 'takeout'} />
              <div className="grow">
                <div className="t">{mn.name}</div>
                <div className="s num">{won(menuAt(mn, sel).price)}</div>
              </div>
              <div className="step">
                <button onClick={() => setCnt(mn.id, n - 1)} disabled={!n} aria-label={`${mn.name} 빼기`}>
                  −
                </button>
                <input
                  className="num"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  name={`cnt-${mn.id}`}
                  value={n || ''}
                  placeholder="0"
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setCnt(mn.id, +e.target.value.replace(/\D/g, ''))}
                  aria-label={`${mn.name} 판매 개수`}
                />
                <button className="plus" onClick={() => setCnt(mn.id, n + 1)} aria-label={`${mn.name} 더하기`}>
                  +
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      {showAdj ? (
        <div className="grid2">
          <label className="field">
            <span>할인한 금액</span>
            <MoneyInput name="adj-disc" value={adj.disc} placeholder="0" onChange={(v) => setAdj('disc', v)} />
          </label>
          <label className="field">
            <span>환불한 금액</span>
            <MoneyInput name="adj-ref" value={adj.ref} placeholder="0" onChange={(v) => setAdj('ref', v)} />
          </label>
        </div>
      ) : (
        <button className="sl-more" onClick={() => setAdjOpen(true)}>
          <Icon name="plus" />
          할인·환불이 있었어요
        </button>
      )}
    </Sheet>
  )
}
