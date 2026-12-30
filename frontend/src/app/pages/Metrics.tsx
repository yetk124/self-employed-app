import { useState } from 'react'
import Icon from '../components/Icon'
import { RdDelta, RdThumb, RdTop } from '../components/rd'
import { aovOf, bepInfo, dayStats, mxRange, mxSum, turnOf, type MxSum, type Period } from '../lib/calc'
import { addD, dk, keysFrom, now, todayKey } from '../lib/date'
import { manN, won } from '../lib/format'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'

type Per = Period | 'c'
const PERS: [Per, string][] = [
  ['d', '오늘'],
  ['w', '이번 주'],
  ['m', '이번 달'],
  ['c', '직접'],
]
/** 비용은 베이지 진하기, 남는 돈만 세이지 그린 */
const C = { profit: '#5fae84', cogs: 'var(--rd-tan1)', fixed: 'var(--rd-tan2)', fee: 'var(--rd-tan3)' }

const shift = (keys: string[], days: number) => keys.map((k) => dk(addD(new Date(k + 'T00:00:00'), days)))
const pts = (vals: number[], w: number, h: number, mx: number) =>
  vals
    .map(
      (v, i) =>
        `${i ? 'L' : 'M'}${vals.length > 1 ? ((i * w) / (vals.length - 1)).toFixed(1) : 0},${(h - (v / mx) * h).toFixed(1)}`,
    )
    .join(' ')

/** 지표 (시안 F3): 남은 돈 → 매출 흐름 → 매출 대비 순이익률 → 손익분기점 → 메뉴별 남긴 돈 → 내가 보는 지표 */
export default function Metrics() {
  const S = useStore()
  const { open, go, salesToday } = useUi()
  const t = now(),
    td = new Date(t.getFullYear(), t.getMonth(), t.getDate())
  const [per, setPer] = useState<Per>('m')
  const [ca, setCa] = useState(dk(addD(td, -6)))
  const [cb, setCb] = useState(todayKey())

  // 기간과 비교 기간
  let curK: string[], prevK: string[], label: string, pl: string
  if (per === 'c') {
    const a = new Date(ca + 'T00:00:00'),
      b = new Date((cb < ca ? ca : cb) + 'T00:00:00')
    curK = keysFrom(a, b)
    prevK = shift(curK, -curK.length)
    label = `${+ca.slice(5, 7)}.${+ca.slice(8)} – ${+cb.slice(5, 7)}.${+cb.slice(8)}`
    pl = '바로 전 같은 기간'
  } else {
    const R = mxRange(per)
    curK = R.cur
    prevK = per === 'd' ? shift(R.cur, -7) : R.prev
    label = R.label
    pl = per === 'd' ? '지난주 같은 요일' : R.pl
  }
  const cash = per === 'm'
  const cur = mxSum(S, curK, cash),
    prev = mxSum(S, prevK, cash)
  const spend = cur.cogs + cur.fee + cur.fixed

  // 매출 흐름: 하루짜리면 최근 7일로 보여줘요
  const flowK = curK.length > 1 ? curK : keysFrom(addD(td, -6), td),
    flowP =
      per === 'd' || per === 'w'
        ? shift(flowK, -7)
        : per === 'm'
          ? prevK.concat([]).slice(0, flowK.length)
          : shift(flowK, -flowK.length)
  const today = todayKey()
  const fv = flowK.map((k) => (k > today ? 0 : dayStats(S, k).rev)),
    pv = flowP.map((k) => dayStats(S, k).rev),
    fmx = Math.max(1, ...fv, ...pv)

  // 매출 대비 비율 (순매출 = 100)
  const part = (s: MxSum) => {
    const n = s.net > 0 ? s.net : 0,
      p = (v: number) => (n ? Math.max(0, (v / n) * 100) : 0)
    return { profit: p(s.profit), cogs: p(s.cogs), fixed: p(s.fixed), fee: p(s.fee) }
  }
  const cp = part(cur),
    pp = part(prev),
    prevNoFix = prev.net > 0 && !prev.fixed && cur.fixed > 0
  const ring = 2 * Math.PI * 56
  let off = 0
  const arcs = (['profit', 'cogs', 'fixed', 'fee'] as const).map((k) => {
    const tot = cp.profit + cp.cogs + cp.fixed + cp.fee || 1,
      L = (ring * cp[k]) / tot,
      el = (
        <circle
          key={k}
          cx="75"
          cy="75"
          r="56"
          fill="none"
          stroke={C[k]}
          strokeWidth="24"
          strokeDasharray={`${Math.max(0, L - 1.5).toFixed(1)} ${(ring - L + 1.5).toFixed(1)}`}
          strokeDashoffset={(-off).toFixed(1)}
          transform="rotate(-90 75 75)"
        />
      )
    off += L
    return el
  })

  // 손익분기점: 이번 달 누적 매출 vs 본전선
  const bep = bepInfo(S)
  const mk = keysFrom(new Date(td.getFullYear(), td.getMonth(), 1), td)
  const cum: number[] = []
  mk.forEach((k, i) => cum.push((i ? cum[i - 1] : 0) + dayStats(S, k).rev))
  const acc = cum.length ? cum[cum.length - 1] : 0
  const W = 318,
    H = 150,
    bmx = Math.max(bep.month ?? 0, acc, 1) * 1.08
  const X = (i: number) => (mk.length > 1 ? (i * W) / (mk.length - 1) : 0),
    Y = (v: number) => H - (v / bmx) * H
  const crossI = bep.month ? cum.findIndex((v) => v >= bep.month!) : -1
  const by = bep.month ? Y(bep.month) : 0
  const line = cum.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')

  // 메뉴별 남긴 돈 TOP 3
  const agg: Record<string, { n: number; p: number }> = {}
  curK.forEach((k) => {
    if (k > today) return
    dayStats(S, k).per.forEach((x) => {
      const a = (agg[x.m.id] ??= { n: 0, p: 0 })
      a.n += x.n
      a.p += x.p
    })
  })
  const top = Object.entries(agg)
    .sort((a, b) => b[1].p - a[1].p)
    .slice(0, 3)
    .map(([id, v]) => ({ m: S.menus.find((x) => x.id === id), ...v }))
    .filter((x) => x.m)

  // 내가 보는 지표: 매출 흐름과 같은 날들로 이번(실선) vs 이전(점선)
  const bs = flowK.map((k) => (k > today ? null : mxSum(S, [k]))),
    bp = flowP.map((k) => mxSum(S, [k]))
  const slot: [number, number] = [
    +(S.settings.open || '11:00').split(':')[0],
    +(S.settings.close || '21:30').split(':')[0] || 24,
  ]
  const rate = (s: MxSum) => (s.net > 0 ? (s.cogs / s.net) * 100 : 0)
  const KPI: { name: string; v: string; f: (s: MxSum) => number; pct?: boolean }[] = [
    { name: '순매출', v: `${manN(cur.net)}만원`, f: (s) => s.net },
    { name: '원가율', v: `${rate(cur).toFixed(1)}%`, f: rate, pct: true },
    { name: '객단가', v: won(aovOf(cur)), f: aovOf },
    { name: '테이블 회전율', v: `${turnOf(S, cur, slot).toFixed(1)}회`, f: (s) => turnOf(S, s, slot) },
  ]

  return (
    <>
      <RdTop
        title={
          <span style={{ display: 'flex', alignItems: 'center', gap: 2, marginLeft: -10 }}>
            <button className="rd-iconbtn" onClick={() => go('/')} aria-label="홈으로">
              <Icon name="l" />
            </button>
            지표
          </span>
        }
      />
      <div className="rd-stack">
        <div className="rd-strip">
          <div className="rd-seg" role="tablist" aria-label="기간">
            {PERS.map(([k, l]) => (
              <button key={k} role="tab" aria-selected={per === k} onClick={() => setPer(k)}>
                {l}
              </button>
            ))}
          </div>
          {per === 'c' && (
            <div className="rd-dates">
              <input
                type="date"
                value={ca}
                max={todayKey()}
                onChange={(e) => e.target.value && setCa(e.target.value)}
                aria-label="시작 날짜"
                name="mx-a"
              />
              <span>~</span>
              <input
                type="date"
                value={cb}
                max={todayKey()}
                onChange={(e) => e.target.value && setCb(e.target.value)}
                aria-label="끝 날짜"
                name="mx-b"
              />
            </div>
          )}
        </div>

        {!cur.cnt && (
          <section className="rd-card rd-blank" aria-label="기록 없음">
            <img src="/img/mascot.webp" width="96" height="120" alt="" />
            <b>이 기간에는 판매 기록이 없어요</b>
            <p>하루만 입력해도 남은 돈과 이익률을 바로 볼 수 있어요.</p>
            <button className="rd-cta" onClick={salesToday}>
              오늘 판매 입력하기
            </button>
          </section>
        )}
        {cur.cnt > 0 && (
          <>
            <section className="rd-card" aria-label="남은 돈">
              <div className="rd-sub">{label} 남은 돈</div>
              <div className="rd-big num" style={{ fontSize: 32, marginTop: 4 }}>
                {cur.profit < 0 ? '−' : ''}
                {won(Math.abs(cur.profit))}
              </div>
              {prev.profit > 0 && !prevNoFix && (
                <div style={{ fontSize: 12.5, color: 'var(--rd-mut)', marginTop: 2 }}>
                  {pl}보다 <RdDelta cur={cur.profit} prev={prev.profit} />
                </div>
              )}
              <div className="rd-sum3">
                <div>
                  <small>매출</small>
                  <b className="num">{won(cur.net).replace('원', '')}</b>
                </div>
                <div>
                  <small>나간 돈</small>
                  <b className="num">{won(spend).replace('원', '')}</b>
                </div>
              </div>
              {cur.fixEst && <p className="rd-foot">이번 달 고정비를 아직 안 넣어서 지난달 값으로 계산했어요.</p>}
            </section>

            <section className="rd-card" aria-labelledby="mx-flow">
              <div className="rd-ch">
                <h2 className="rd-h2" id="mx-flow">
                  매출 흐름
                </h2>
                <span className="rd-mini">
                  <span>
                    <i style={{ height: 3, borderRadius: 2, background: 'var(--rd-coral)' }} />
                    {per === 'd' ? '최근 7일' : '이번'}
                  </span>
                  <span>
                    <i style={{ borderTop: '2px dashed #c9b8ae' }} />
                    {per === 'm' ? '지난달' : '그 전'}
                  </span>
                </span>
              </div>
              <svg
                viewBox="0 0 320 110"
                style={{ display: 'block', width: '100%', height: 'auto', marginTop: 14 }}
                role="img"
                aria-label="이번 기간과 지난 기간 하루 매출 비교"
              >
                <defs>
                  <linearGradient id="rd-flow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="var(--rd-coral)" stopOpacity="0.22" />
                    <stop offset="1" stopColor="var(--rd-coral)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={pts(fv, 320, 100, fmx) + ' L320,110 L0,110 Z'} fill="url(#rd-flow)" />
                <path d={pts(pv, 320, 100, fmx)} fill="none" stroke="#c9b8ae" strokeWidth="1.3" strokeDasharray="4 3" />
                <path
                  d={pts(fv, 320, 100, fmx)}
                  fill="none"
                  stroke="var(--rd-coral)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="rd-axis num">
                <span>{+flowK[0].slice(5, 7) + '.' + +flowK[0].slice(8)}</span>
                <span>{+flowK[flowK.length - 1].slice(5, 7) + '.' + +flowK[flowK.length - 1].slice(8)}</span>
              </div>
            </section>

            <section className="rd-card" aria-labelledby="mx-cost">
              <div className="rd-ch">
                <h2 className="rd-h2" id="mx-cost">
                  매출 대비 순이익률
                </h2>
                <span className="rd-aside">{label} 기준</span>
              </div>
              {cur.net > 0 ? (
                <>
                  <div className="rd-donut">
                    <div className="ring">
                      <svg
                        width="150"
                        height="150"
                        viewBox="0 0 150 150"
                        role="img"
                        aria-label={`매출 대비 순이익 ${Math.round(cp.profit)}%, 원가 ${Math.round(cp.cogs)}%, 고정비 ${Math.round(cp.fixed)}%, 수수료 ${Math.round(cp.fee)}%`}
                      >
                        {arcs}
                      </svg>
                      <div>
                        <span>
                          <b className={'num' + (cur.profit < 0 ? ' loss' : '')}>
                            {cur.profit < 0 ? '적자' : Math.round(cp.profit) + '%'}
                          </b>
                          <small>순이익률</small>
                        </span>
                      </div>
                    </div>
                    <div className="rd-leg">
                      {(
                        [
                          ['profit', '순이익'],
                          ['cogs', '원가 (식자재)'],
                          ['fixed', '고정비'],
                          ['fee', '수수료·포장비'],
                        ] as const
                      ).map(([k, l]) => (
                        <div key={k} className={k === 'profit' ? 'on' : ''}>
                          <i style={{ background: C[k] }} />
                          <span>{l}</span>
                          <b className="num" style={{ fontWeight: k === 'profit' ? 700 : 500 }}>
                            {Math.round(cp[k])}%
                          </b>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{ height: 1, background: 'var(--rd-line)', margin: '18px 0 14px' }} />
                  <div className="rd-ch">
                    <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--rd-ink)' }}>{pl} 대비</span>
                  </div>
                  {prevNoFix ? (
                    <p className="rd-foot">
                      지난 기간은 고정비를 안 넣어서 비교가 어려워요.{' '}
                      <button
                        style={{ color: 'var(--rd-coral-t)', fontWeight: 700 }}
                        onClick={() => open({ kind: 'fixed' })}
                      >
                        넣으러 가기
                      </button>
                    </p>
                  ) : prev.net > 0 ? (
                    <>
                      {[
                        ['이번', cp, true],
                        ['이전', pp, false],
                      ].map(([l, p, isCur]) => {
                        const q = p as typeof cp
                        return (
                          <div key={l as string} className={'rd-cmp' + (isCur ? ' cur' : '')}>
                            <span>{l as string}</span>
                            <div>
                              {(['profit', 'cogs', 'fixed', 'fee'] as const).map((k) => (
                                <i key={k} style={{ width: q[k] + '%', background: C[k] }} />
                              ))}
                            </div>
                            <b className="num">{Math.round(q.profit)}%</b>
                          </div>
                        )
                      })}
                      <p className="rd-foot" style={{ fontSize: 13, color: 'var(--rd-ink2)' }}>
                        {pl}보다 <RdDelta cur={cp.profit} prev={pp.profit} diff unit="%p" />
                      </p>
                    </>
                  ) : (
                    <p className="rd-foot">비교할 기간에 판매 기록이 없어요.</p>
                  )}
                  <p className="rd-foot">인건비는 아직 입력 기능이 없어요.</p>
                </>
              ) : (
                <p className="rd-empty">이 기간에 판매가 없어요.</p>
              )}
            </section>
          </>
        )}

        <section className="rd-card" aria-labelledby="mx-bep" id="mx-bep-sec">
          <div className="rd-ch">
            <h2 className="rd-h2" id="mx-bep">
              손익분기점
            </h2>
            {bep.month && <span className="rd-mid num">{manN(bep.month)}만원</span>}
          </div>
          {bep.month && bep.rate != null ? (
            <>
              <div style={{ fontSize: 13.5, color: 'var(--rd-ink2)', marginTop: 6 }}>
                이번 달{' '}
                <b className="num" style={{ color: 'var(--rd-ink)' }}>
                  {Math.round(bep.rate * 100)}% 달성
                </b>
                {crossI >= 0
                  ? ` · ${t.getMonth() + 1}월 ${crossI + 1}일에 넘었어요`
                  : ` · 본전까지 ${manN(bep.month - acc)}만원 남았어요`}
              </div>
              <div className="rd-bep">
                <svg
                  viewBox={`0 0 ${W} ${H + 2}`}
                  style={{ display: 'block', width: '100%', height: 'auto' }}
                  role="img"
                  aria-label="이번 달 누적 매출과 손익분기점"
                >
                  <defs>
                    <clipPath id="rd-above">
                      <rect x="0" y="0" width={W} height={by} />
                    </clipPath>
                  </defs>
                  {mk.length > 1 && (
                    <>
                      <path d={`${line} L${X(mk.length - 1)},${H} L0,${H} Z`} fill="var(--rd-line)" />
                      <path
                        d={`${line} L${X(mk.length - 1)},${H} L0,${H} Z`}
                        fill="var(--rd-green-w)"
                        clipPath="url(#rd-above)"
                      />
                    </>
                  )}
                  <path d={`M0,${by} L${W},${by}`} stroke="var(--rd-mut)" strokeWidth="1" strokeDasharray="4 3" />
                  <path d={line} fill="none" stroke="var(--rd-ink)" strokeWidth="1.6" strokeLinejoin="round" />
                  {crossI >= 0 && (
                    <circle
                      cx={X(crossI)}
                      cy={Y(cum[crossI])}
                      r="4"
                      fill="var(--rd-green)"
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  )}
                </svg>
                <span
                  className="lab"
                  style={{ left: 4, top: `${(((by - 22) / (H + 2)) * 100).toFixed(1)}%`, color: 'var(--rd-ink2)' }}
                >
                  본전선 {manN(bep.month)}만원
                </span>
                {crossI >= 0 && (
                  <>
                    <span
                      className="lab"
                      style={{
                        right: 6,
                        top: `${(((by - 24) / (H + 2)) * 100).toFixed(1)}%`,
                        color: 'var(--rd-green-t)',
                      }}
                    >
                      ↑ 여기부터 진짜 내 돈
                    </span>
                    <div
                      className="pet"
                      style={{
                        left: `calc(${((X(crossI) / W) * 100).toFixed(1)}% - 62px)`,
                        top: `calc(${((Y(cum[crossI]) / (H + 2)) * 100).toFixed(1)}% - 78px)`,
                      }}
                    >
                      <img src="/img/mascot-happy.webp" width="46" height="58" alt="" />
                      <span>{crossI + 1}일에 본전!</span>
                    </div>
                  </>
                )}
              </div>
              <div className="rd-axis num">
                <span>{t.getMonth() + 1}.1</span>
                <span>
                  {t.getMonth() + 1}.{t.getDate()}
                </span>
              </div>
              <p className="rd-foot">
                한 달 고정비 {won(bep.fixed)}
                {bep.fixEst ? ' (이번 달 입력 전이라 지난달 값)' : ''} ÷ 공헌이익률 {(bep.cm * 100).toFixed(1)}% (최근
                30일)
              </p>
            </>
          ) : (
            <>
              <p className="rd-foot" style={{ fontSize: 13.5 }}>
                {bep.fixed
                  ? '최근 30일 판매로는 계산할 수 없어요.'
                  : '고정비를 넣으면 이번 달에 얼마를 팔아야 본전인지 알려 드려요.'}
              </p>
              {!bep.fixed && (
                <button className="rd-darkbtn" style={{ marginTop: 10 }} onClick={() => open({ kind: 'fixed' })}>
                  고정비 입력
                </button>
              )}
            </>
          )}
        </section>

        {cur.cnt > 0 && (
          <>
            <section className="rd-card" aria-labelledby="mx-top">
              <div className="rd-ch">
                <h2 className="rd-h2" id="mx-top">
                  메뉴별로 남긴 돈
                </h2>
                <span className="rd-aside">TOP 3</span>
              </div>
              {top.length ? (
                <>
                  <div style={{ marginTop: 6 }}>
                    {top.map((x, i) => (
                      <div key={x.m!.id} className={'rd-rank' + (i === 0 ? ' first' : '')}>
                        <RdThumb src={x.m!.img} menu />
                        <div className="grow">
                          <div className="hd">
                            <span>{x.m!.name}</span>
                            <b className="num">{(x.p / 10000).toFixed(1)}만원</b>
                          </div>
                          <div className="bot">
                            <div>
                              <i style={{ width: `${Math.max(2, (x.p / top[0].p) * 100).toFixed(0)}%` }} />
                            </div>
                            <small className="num">{x.n}개</small>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="rd-foot">고정비를 빼기 전, 메뉴가 벌어온 돈이에요.</p>
                </>
              ) : (
                <p className="rd-empty">이 기간에 판매가 없어요.</p>
              )}
            </section>

            <section className="rd-card tight" aria-labelledby="mx-kpi">
              <div className="rd-ch" style={{ paddingTop: 12, alignItems: 'center' }}>
                <h2 className="rd-h2" id="mx-kpi">
                  내가 보는 지표
                </h2>
                <span className="rd-mini">
                  <span>
                    <i style={{ height: 3, borderRadius: 2, background: 'var(--rd-ink)' }} />
                    이번
                  </span>
                  <span>
                    <i style={{ borderTop: '2px dashed #cdbfb7' }} />
                    이전
                  </span>
                </span>
              </div>
              <div className="rd-list">
                {KPI.map((k) => {
                  const a = k.f(cur),
                    b = k.f(prev),
                    up = a > b + (k.pct ? 0.05 : 0) && b > 0,
                    down = a < b - (k.pct ? 0.05 : 0) && b > 0
                  const sv = bs.map((s) => (s && s.cnt ? k.f(s) : 0)),
                    spv = bp.map((s) => (s && s.cnt ? k.f(s) : 0)),
                    smx = Math.max(1e-9, ...sv, ...spv)
                  const col = up ? 'var(--rd-up)' : down ? 'var(--rd-down)' : 'var(--rd-mut2)'
                  return (
                    <div key={k.name} className="rd-kpi">
                      <div className="grow">
                        <small>{k.name}</small>
                        <b className="num">{k.v}</b>
                      </div>
                      <div className="r">
                        <svg width="96" height="30" viewBox="-2 -2 94 32" aria-hidden="true">
                          <path
                            d={pts(spv, 90, 26, smx)}
                            fill="none"
                            stroke="#cdbfb7"
                            strokeWidth="1.8"
                            strokeDasharray="3 3"
                          />
                          <path
                            d={pts(sv, 90, 26, smx)}
                            fill="none"
                            stroke={col}
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>
                          {pl}보다{' '}
                          {b > 0 ? <RdDelta cur={a} prev={b} diff={k.pct} unit={k.pct ? '%p' : '%'} /> : <b>–</b>}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
            <p className="rd-foot" style={{ margin: '0 6px', display: 'flex', gap: 4, alignItems: 'center' }}>
              <Icon name="bulb" width={14} height={14} />
              객단가는 판매 메뉴 수를 고객 수로, 회전율은 홀 메뉴 2개를 테이블 1번 이용으로 추정해요.
            </p>
          </>
        )}
      </div>
    </>
  )
}
