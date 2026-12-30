import { useSearchParams } from 'react-router'
import { useState } from 'react'
import Icon from '../components/Icon'
import { RdDelta, RdTop, RdTxRow } from '../components/rd'
import { dayStats, goalOf, isOffDay, isOpenDay, monthSum, rangeSum } from '../lib/calc'
import { dimOf, ds, now, todayKey, WD } from '../lib/date'
import { cmpN, manN, won } from '../lib/format'
import { monthTip, txList, type Tx } from '../lib/insights'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'

/** 장부 (시안 D): 남은 돈 요약 → 달력(일별 매출·지출) → 이번 달 예상 매출 → 한 줄 분석 → 날짜별 거래 */
export default function Ledger() {
  const S = useStore()
  const { sel, setSel, open } = useUi()
  const [params] = useSearchParams()
  const t = now()
  // 거래 내역에서 날짜를 눌러 들어오면(?d=YYYY-MM-DD) 그 달부터 보여줌
  const [ym, setYm] = useState(() => {
    const d = params.get('d')
    if (!d) return { y: t.getFullYear(), m: t.getMonth() }
    const [py, pm] = d.split('-').map(Number)
    return { y: py, m: pm - 1 }
  })
  const { y, m } = ym
  const first = new Date(y, m, 1).getDay(),
    days = dimOf(y, m),
    today = todayKey(),
    G = goalOf(S),
    isCur = y === t.getFullYear() && m === t.getMonth(),
    isFuture = new Date(y, m, 1) > t
  const mon = (dd: number) => {
    const d = new Date(y, m + dd, 1)
    setYm({ y: d.getFullYear(), m: d.getMonth() })
  }

  let openN = 0,
    wins = 0
  const cells = []
  for (let i = 0; i < first; i++) cells.push(<div key={'e' + i} />)
  for (let dd = 1; dd <= days; dd++) {
    const key = ds(y, m, dd),
      st = dayStats(S, key),
      fut = key > today
    if (st.cnt) {
      openN++
      if (st.rev >= G) wins++
    }
    const fx = S.fixed.filter((f) => f.date === key).reduce((a, f) => a + (+f.amount || 0), 0),
      sp = fut ? 0 : st.cost + st.fee + fx
    const off = !st.cnt && isOffDay(S, key)
    const cls = [
      'rd-day',
      fut && 'fut',
      key === today && 'is-today',
      key === sel && 'is-sel',
      off && 'offd',
      new Date(y, m, dd).getDay() === 0 && 'sun',
    ]
      .filter(Boolean)
      .join(' ')
    cells.push(
      <button
        key={key}
        className={cls}
        onClick={() => {
          setSel(key)
          open({ kind: 'day', date: key })
        }}
        aria-label={`${m + 1}월 ${dd}일${off ? ', 휴무' : ''}${st.cnt ? ', 매출 ' + won(st.rev) : ''}${sp ? ', 지출 ' + won(sp) : ''}`}
      >
        <span className="n num">{dd}</span>
        {st.cnt ? (
          <span className="in num">+{cmpN(st.rev)}</span>
        ) : off && !fut ? (
          <span className="offt">휴무</span>
        ) : null}
        {sp ? <span className="out num">−{cmpN(sp)}</span> : null}
      </button>,
    )
  }

  const upto = isCur ? t.getDate() : days,
    pmD = new Date(y, m - 1, 1)
  const c = rangeSum(S, y, m, 1, upto),
    p = rangeSum(S, pmD.getFullYear(), pmD.getMonth(), 1, Math.min(upto, dimOf(pmD.getFullYear(), pmD.getMonth())))
  const ms = monthSum(S, y, m, isCur ? t.getDate() : null)
  const tip = monthTip(S)

  // 이번 달 예상 매출: 지금까지 영업일 평균 × 이번 달 영업일 (휴무일 빼고)
  const prevFull = rangeSum(S, pmD.getFullYear(), pmD.getMonth(), 1, dimOf(pmD.getFullYear(), pmD.getMonth())).rev
  let elO = 0,
    totO = 0
  if (isCur)
    for (let d = 1; d <= days; d++) {
      const k = ds(y, m, d),
        o = d <= t.getDate() ? isOpenDay(S, k) : !isOffDay(S, k)
      if (o) {
        totO++
        if (d <= t.getDate()) elO++
      }
    }
  const proj = isCur && elO ? Math.round((c.rev / elO) * totO) : c.rev,
    diff = proj - prevFull

  // 거래 내역: 날짜별로 묶기
  const all = txList(S, y, m),
    shown = all.slice(0, 12),
    groups: { date: string; list: Tx[]; net: number }[] = []
  shown.forEach((x) => {
    let g = groups.find((a) => a.date === x.date)
    if (!g) groups.push((g = { date: x.date, list: [], net: 0 }))
    g.list.push(x)
    if (x.kind !== 'buy') g.net += x.amt
  })

  return (
    <>
      <RdTop
        title="장부"
        right={
          <div className="rd-mnav">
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
        }
      />
      <div className="rd-stack">
        {all.length === 0 ? (
          <section className="rd-card rd-blank row" aria-label={`${m + 1}월 요약`}>
            <img src="/img/mascot.webp" width="72" height="90" alt="" />
            <span>
              <b>{m + 1}월 기록이 아직 없어요</b>
              <p>아래 달력에서 날짜를 누르면 지난 판매도 넣을 수 있어요.</p>
            </span>
          </section>
        ) : (
          <section className="rd-card" aria-label={`${m + 1}월 요약`}>
            <div className="rd-sub">{isCur ? `${m + 1}월 1일 ~ 오늘 남은 돈` : `${m + 1}월 남은 돈`}</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="rd-big num" style={{ fontSize: 30 }}>
                {ms.profit >= 0 ? '+' : '−'}
                {won(Math.abs(ms.profit))}
              </span>
              {ms.profit > 0 && (
                <img src="/img/mascot-happy.webp" width="46" height="58" alt="" style={{ width: 46, height: 'auto' }} />
              )}
            </div>
            <div className="rd-sum3">
              <div className="pink">
                <small>매출</small>
                <b className="num">{won(ms.rev).replace('원', '')}</b>
              </div>
              <div>
                <small>지출</small>
                <b className="num">{won(ms.spend).replace('원', '')}</b>
              </div>
              <div>
                <small>판매량</small>
                <b className="num">{c.cnt.toLocaleString('ko-KR')}개</b>
              </div>
            </div>
            {!isFuture && p.rev > 0 && (
              <p className="rd-foot" style={{ marginTop: 10 }}>
                지난달 같은 기간보다 매출 <RdDelta cur={c.rev} prev={p.rev} />
              </p>
            )}
          </section>
        )}

        <section className="rd-card" style={{ padding: '16px 10px 12px' }} aria-labelledby="h-cal">
          <h2 className="sr" id="h-cal">
            {m + 1}월 달력
          </h2>
          <div className="rd-cal">
            {WD.map((w, i) => (
              <div key={w} className={'wd' + (i === 0 ? ' sun' : '')}>
                {w}
              </div>
            ))}
            {cells}
          </div>
          <div className="rd-legend">
            <span>
              <b style={{ color: 'var(--rd-ink)' }}>+</b> 매출 (만원)
            </span>
            <span>
              <b>−</b> 지출 (만원)
            </span>
          </div>
          <p className="rd-foot" style={{ textAlign: 'center' }}>
            목표 {won(G)} 달성{' '}
            <b className="num" style={{ color: 'var(--rd-ink)' }}>
              {wins}일
            </b>{' '}
            / 영업 {openN}일
          </p>
        </section>

        {!isFuture && c.rev > 0 && (
          <section className="rd-card" aria-labelledby="h-proj">
            <div className="rd-ch">
              <h2 className="rd-h2" id="h-proj">
                {isCur ? `${m + 1}월 예상 매출` : `${m + 1}월 매출`}
              </h2>
              {isCur && <span className="rd-aside">남은 영업일 {totO - elO}일</span>}
            </div>
            <div className="rd-mid num" style={{ fontSize: 28, marginTop: 8 }}>
              {manN(proj)}만원
            </div>
            {prevFull > 0 && (
              <div className="rd-sub" style={{ color: 'var(--rd-ink2)', marginTop: 2 }}>
                {pmD.getMonth() + 1}월보다{' '}
                <b className="num" style={{ color: 'var(--rd-ink)' }}>
                  {manN(Math.abs(diff))}만원
                </b>{' '}
                {isCur ? (diff >= 0 ? '더 벌 것 같아요' : '덜 벌 것 같아요') : diff >= 0 ? '늘었어요' : '줄었어요'}
              </div>
            )}
            {isCur && proj > 0 && (
              <>
                <div className="rd-proj" aria-hidden="true">
                  <i style={{ width: `${Math.min(100, (c.rev / proj) * 100).toFixed(1)}%` }} />
                  <i style={{ flex: 1 }} />
                </div>
                <div className="rd-axis">
                  <span className="num">지금까지 {manN(c.rev)}만</span>
                  <span className="num">예상 {manN(proj)}만</span>
                </div>
              </>
            )}
          </section>
        )}

        {tip && (
          <div className="rd-tip" style={{ alignItems: 'flex-end', padding: '16px 16px 0', overflow: 'hidden' }}>
            <div style={{ flex: 1, paddingBottom: 16 }}>
              <span className="t">셰프의 한 줄 분석</span>
              <p>
                <b>{tip.best}요일</b> 매출이 가장 높고 <b>{tip.worst}요일</b>이 가장 낮아요. {tip.worst}요일엔 점심
                세트처럼 손님을 부르는 메뉴를 고민해 보세요.
              </p>
            </div>
            <img src="/img/mascot-sad.webp" width="70" height="90" alt="" style={{ width: 70 }} />
          </div>
        )}

        {groups.length > 0 && (
          <section className="rd-card" id="sec-mtx" style={{ padding: '6px 20px 14px' }} aria-labelledby="h-mtx">
            <h2 className="sr" id="h-mtx">
              {m + 1}월 거래 내역
            </h2>
            {groups.map((g) => {
              const [, mm, dd] = g.date.split('-')
              return (
                <div key={g.date}>
                  <div className="rd-gh num">
                    <span>
                      {+mm}월 {+dd}일 ({WD[new Date(+g.date.slice(0, 4), +mm - 1, +dd).getDay()]})
                    </span>
                    {/* 한 건뿐이면 아래 줄과 같은 금액이라 합계를 안 보여줘요 */}
                    {g.list.length > 1 && (
                      <span>
                        {g.net >= 0 ? '+' : '−'}
                        {won(Math.abs(g.net))}
                      </span>
                    )}
                  </div>
                  <div className="rd-tx">
                    {g.list.map((x) => (
                      <RdTxRow key={x.kind + (x.id ?? x.date)} x={x} />
                    ))}
                  </div>
                </div>
              )
            })}
            {all.length > shown.length && (
              <button
                className="rd-note"
                style={{ justifyContent: 'center', fontWeight: 700, marginTop: 8 }}
                onClick={() => open({ kind: 'txAll', y, m })}
              >
                {m + 1}월 거래 {all.length}건 모두 보기
              </button>
            )}
          </section>
        )}
      </div>
    </>
  )
}
