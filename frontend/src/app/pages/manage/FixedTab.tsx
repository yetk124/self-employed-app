import { useState } from 'react'
import { toast } from '@/shared/toast'
import Icon, { type IconName } from '../../components/Icon'
import { bepInfo, isOpenDay, isOffDay } from '../../lib/calc'
import { dimOf, ds, now } from '../../lib/date'
import { manN, uid, won } from '../../lib/format'
import { store, useStore } from '../../state/store'
import { useUi } from '../../state/ui'

/** 금액 순서대로: 가장 큰 항목만 진한 코랄, 나머지는 옅게 */
const SHADE = ['#ec5a5f', '#f6b8b5', '#fbdad8', '#fde9e7', '#fef3f2']

/** 이름을 보고 아이콘 고르기 */
const iconOf = (name: string): IconName =>
  /월세|임대|관리비/.test(name)
    ? 'home'
    : /전기|가스|수도/.test(name)
      ? 'bolt'
      : /알바|인건|급여|직원/.test(name)
        ? 'person'
        : 'bill'

/** 고정비 (시안 고정비 D): 이번 달 합계·하루 환산 → 항목 비율 → 목록 → 손익분기점 → 지난 달 */
export default function FixedTab() {
  const S = useStore()
  const { open, go } = useUi()
  const t = now()
  const [ym, setYm] = useState({ y: t.getFullYear(), m: t.getMonth() })
  const { y, m } = ym,
    isCur = y === t.getFullYear() && m === t.getMonth()
  const pre = ds(y, m, 1).slice(0, 7)
  const list = S.fixed.filter((f) => f.date.startsWith(pre)).sort((a, b) => (+b.amount || 0) - (+a.amount || 0))
  // 이번 달이 비어 있으면 지난달 항목을 그대로 가져올 수 있게
  const lastPre = ds(new Date(y, m - 1, 1).getFullYear(), new Date(y, m - 1, 1).getMonth(), 1).slice(0, 7)
  const last = S.fixed.filter((f) => f.date.startsWith(lastPre))
  const copyLast = () => {
    store.update((s) => {
      last.forEach((f) => s.fixed.push({ ...f, id: uid(), date: ds(y, m, Math.min(+f.date.slice(8), dimOf(y, m))) }))
    })
    toast(`지난달 고정비 ${last.length}개를 가져왔어요. 금액이 다르면 눌러서 고쳐 주세요.`)
  }
  const tot = list.reduce((a, f) => a + (+f.amount || 0), 0)
  // 이번 달 영업일 (휴무일 빼고)
  let openDays = 0
  for (let d = 1; d <= dimOf(y, m); d++) {
    const k = ds(y, m, d)
    if (isCur && d <= t.getDate() ? isOpenDay(S, k) : !isOffDay(S, k)) openDays++
  }
  const perDay = openDays ? tot / openDays : 0
  const bep = bepInfo(S)
  const mon = (dd: number) => {
    const d = new Date(y, m + dd, 1)
    setYm({ y: d.getFullYear(), m: d.getMonth() })
  }

  return (
    <>
      <section className="rd-card" aria-label={`${m + 1}월 고정비`}>
        <div className="rd-mnav" style={{ justifyContent: 'space-between' }}>
          <button onClick={() => mon(-1)} aria-label="이전 달">
            <Icon name="l" />
          </button>
          <span className="num">
            {y}년 {m + 1}월
          </span>
          <button onClick={() => mon(1)} aria-label="다음 달" disabled={isCur}>
            <Icon name="r" />
          </button>
        </div>
        <div style={{ textAlign: 'center', marginTop: 10 }}>
          <div className="rd-sub">{isCur ? '이번 달' : `${m + 1}월`} 고정비</div>
          <div className="rd-big num" style={{ fontSize: 34, marginTop: 2 }}>
            {won(tot)}
          </div>
          {tot > 0 && (
            <div className="rd-sub" style={{ color: 'var(--rd-ink2)', marginTop: 4 }}>
              영업일 기준 하루 약 <b className="num">{won(Math.round(perDay / 100) * 100)}</b>
            </div>
          )}
        </div>
        {tot > 0 && (
          <>
            <div className="rd-fbar" aria-hidden="true">
              {list.map((f, i) => (
                <i
                  key={f.id}
                  style={{
                    width: `${(((+f.amount || 0) / tot) * 100).toFixed(1)}%`,
                    background: SHADE[Math.min(i, SHADE.length - 1)],
                  }}
                />
              ))}
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px 14px',
                justifyContent: 'center',
                fontSize: 12,
                color: 'var(--rd-mut)',
                marginTop: 10,
              }}
            >
              {list.slice(0, 5).map((f, i) => (
                <span key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <i
                    className="rd-sw"
                    style={{ width: 10, height: 10, background: SHADE[Math.min(i, SHADE.length - 1)] }}
                  />
                  {f.name}
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      {list.length ? (
        <section className="rd-card tight">
          <div className="rd-list">
            {list.map((f) => (
              <button key={f.id} className="rd-row" onClick={() => open({ kind: 'fixed', id: f.id })}>
                <span className="rd-ico coral">
                  <Icon name={iconOf(f.name)} />
                </span>
                <span className="grow">
                  <span className="t" style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 16 }}>
                    {f.name}
                  </span>
                  <span className="s num">
                    {+f.date.slice(5, 7)}월 {+f.date.slice(8)}일 냄
                  </span>
                </span>
                <span style={{ textAlign: 'right' }}>
                  <b
                    className="num"
                    style={{
                      display: 'block',
                      fontFamily: 'var(--display)',
                      fontWeight: 700,
                      fontSize: 16,
                      color: 'var(--rd-ink)',
                    }}
                  >
                    {won(+f.amount)}
                  </b>
                  <span className="rd-aside num">{tot ? Math.round(((+f.amount || 0) / tot) * 100) : 0}%</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <div className="rd-card">
          <img src="/icons/3d/wallet.png" alt="" width={96} height={96} style={{ display: 'block', margin: '0 auto 8px' }} />
          <p className="rd-empty" style={{ padding: '4px 0 12px' }}>
            {m + 1}월에 등록한 고정비가 없어요.
            <br />
            월세, 관리비, 전기세처럼 매달 나가는 돈을 넣어 보세요.
          </p>
          {last.length > 0 ? (
            <>
              <button className="rd-cta" onClick={copyLast}>
                지난달 {last.length}개 그대로 가져오기
              </button>
              <button className="rd-plain" onClick={() => open({ kind: 'fixed' })}>
                직접 추가할게요
              </button>
            </>
          ) : (
            <button className="rd-cta" onClick={() => open({ kind: 'fixed' })}>
              <Icon name="plus" />
              고정비 추가
            </button>
          )}
        </div>
      )}

      {isCur && bep.month && (
        <button className="rd-tip" style={{ width: '100%', textAlign: 'left' }} onClick={() => go('/metrics#mx-bep')}>
          <img src="/img/mascot-happy.webp" width="46" height="58" alt="" style={{ width: 46 }} />
          <span style={{ flex: 1 }}>
            <span style={{ display: 'block', fontSize: 13, color: 'var(--rd-ink2)' }}>
              이 고정비로 계산한 손익분기점
            </span>
            <span
              className="num"
              style={{
                display: 'block',
                fontFamily: 'var(--display)',
                fontWeight: 700,
                fontSize: 20,
                color: 'var(--rd-ink)',
              }}
            >
              한 달 매출 {manN(bep.month)}만원
            </span>
          </span>
          <Icon name="chev" width={20} height={20} style={{ color: 'var(--rd-faint)' }} />
        </button>
      )}
      <p className="rd-foot" style={{ margin: '0 6px' }}>
        낸 날짜 기준으로 장부에 들어가요. 매달 반복되는 돈만 넣어 주세요. 테이블 수는 설정에서 바꿔요.
      </p>
    </>
  )
}
