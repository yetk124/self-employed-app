import { useEffect, useRef, useState, type UIEvent } from 'react'
import Icon from '../components/Icon'
import { RdDelta, RdTxRow } from '../components/rd'
import { bepInfo, dayStats, goalOf, isOffDay, monthSum, mxBuckets, mxSum } from '../lib/calc'
import { addD, keysFrom, now, todayKey, WD } from '../lib/date'
import { manN, won } from '../lib/format'
import { alerts, insightMenu, monthTip, txList } from '../lib/insights'
import { starter } from '../lib/starter'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'
import { useCountUp } from '../lib/useCountUp'

/** 홈: 대표 색 머리(인사) → 오늘 매출·입력 버튼·바로가기 → 배너 → 이번 달 → 최근 7일 → 최근 거래 */
export default function Home() {
  const S = useStore()
  const { go, open, salesToday, openReceipt, openAuth } = useUi()
  const t = now(),
    y = t.getFullYear(),
    m = t.getMonth(),
    today = todayKey()
  const st = dayStats(S, today),
    G = goalOf(S),
    pct = G ? Math.min(100, Math.round((st.rev / G) * 100)) : 0,
    left = Math.max(0, G - st.rev)
  const cur = monthSum(S, y, m, t.getDate()),
    pd = new Date(y, m - 1, 1),
    prev = monthSum(S, pd.getFullYear(), pd.getMonth(), t.getDate())
  const bep = bepInfo(S)
  const al = alerts(S),
    ins = insightMenu(S),
    tip = monthTip(S),
    tx = txList(S, y, m).slice(0, 5)
  const insMenu = S.menus.find((x) => x.name === ins.main)

  // 최근 7일 (오늘 포함) vs 그 전 7일
  const B = mxBuckets('d'),
    vals = B.map((b) => dayStats(S, b.keys[0]).rev),
    mx = Math.max(1, ...vals),
    sum7 = vals.reduce((a, v) => a + v, 0),
    td = new Date(y, m, t.getDate()),
    prev7 = mxSum(S, keysFrom(addD(td, -13), addD(td, -7))).net

  const start = starter(S)

  // 배너: 지금 몇 번째인지
  const [ban, setBan] = useState(0)
  const onBan = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    setBan(Math.round(el.scrollLeft / Math.max(1, el.clientWidth - 30)))
  }

  const off = !st.cnt && isOffDay(S, today)
  const done = st.cnt > 0 && !left
  const revA = useCountUp(st.rev),
    profitA = useCountUp(cur.profit),
    pctA = useCountUp(pct)
  const hr = t.getHours()
  const greet = !start.sale
    ? ['반가워요 사장님', '첫 장부를 시작해 볼까요']
    : done
      ? ['오늘 목표를 채웠어요', '정말 고생 많았어요']
      : off
        ? ['오늘은 쉬는 날', '푹 쉬고 내일 만나요']
        : hr < 11
          ? ['좋은 아침이에요', '오늘 장사도 화이팅']
          : hr < 15
            ? ['점심 장사 시간이에요', '오늘도 화이팅']
            : hr < 21
              ? ['저녁 장사 시간이에요', '조금만 더 힘내요']
              : ['오늘도 수고했어요', '마감 정리만 남았어요']

  // 강아지를 누르면 한마디
  const LINES = done
    ? ['오늘 목표 달성! 최고예요', '이 기세로 이번 달도 가요!', '사장님 오늘 대박이에요']
    : st.cnt
      ? ['조금만 더 힘내요!', `목표까지 ${Math.round(100 - pct)}% 남았어요`, '오늘도 잘하고 있어요']
      : off
        ? ['오늘은 푹 쉬어요', '쉬는 것도 장사예요']
        : ['오늘도 화이팅!', '영업 끝나면 저를 불러주세요', '재료 준비 잘 했나요?']
  const [say, setSay] = useState<{ t: string; n: number } | null>(null)
  useEffect(() => {
    if (!say) return
    const id = setTimeout(() => setSay(null), 2200)
    return () => clearTimeout(id)
  }, [say])
  const poke = () => setSay((p) => ({ t: LINES[((p?.n ?? -1) + 1) % LINES.length], n: (p?.n ?? -1) + 1 }))
  const banners = 2 + (tip ? 1 : 0)

  // 배너 자동 넘김: 3.5초마다. 손대고 있는 동안은 멈춤
  const banRow = useRef<HTMLDivElement>(null)
  const [hold, setHold] = useState(false)
  useEffect(() => {
    if (hold || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setTimeout(() => {
      const el = banRow.current
      if (el) el.scrollTo({ left: ((ban + 1) % banners) * (el.clientWidth - 30), behavior: 'smooth' })
    }, 3500)
    return () => clearTimeout(id)
  }, [ban, banners, hold])

  return (
    <>
      <header className="rd-hero">
        <div className="rd-hero-top">
          <button className="rd-hero-store" onClick={() => go('/settings')} aria-label="가게 정보와 설정">
            <span>{S.settings.store || '우리 가게'}</span>
            <Icon name="down" />
          </button>
          <span className="rd-hero-r">
            {!S.user && (
              <button className="rd-hero-login" onClick={() => openAuth()}>
                로그인
              </button>
            )}
            <button
              className="rd-iconbtn"
              onClick={() => open({ kind: 'bell' })}
              aria-label={'알림' + (al.length ? ' ' + al.length + '개' : '')}
            >
              <Icon name="bell" />
              {al.length > 0 && <span className="bd" />}
            </button>
          </span>
        </div>
        <h1>
          {greet[0]}
          <br />
          {greet[1]}
        </h1>
        <p className="rd-hero-date">
          {m + 1}월 {t.getDate()}일 {WD[t.getDay()]}요일
        </p>
        <button
          className={'rd-mascot' + (done ? ' hop' : '') + (say ? ' poke' : '')}
          key={say?.n ?? 'm'}
          onClick={poke}
          aria-label="강아지 한마디 듣기"
        >
          <img src={st.cnt ? '/img/mascot-happy.webp' : '/img/mascot.webp'} width="92" height="117" alt="" />
          {done && <span className="rd-spark" aria-hidden="true" />}
        </button>
        {say && (
          <span className="rd-bubble" role="status">
            {say.t}
          </span>
        )}
      </header>

      <div className="rd-stack rd-enter">
        <section className="rd-card rd-today" aria-label="오늘 매출과 목표">
          <div className="rd-sub">오늘 매출</div>
          <div className="rd-today-n">
            <b className="num">{won(revA)}</b>
            {done ? <span className="rd-done-chip">목표 달성</span> : <span className="num">{pctA}%</span>}
          </div>
          <div className={'rd-prog' + (done ? ' done' : '')} style={{ marginTop: 12 }}>
            <i style={{ width: pct + '%' }} />
          </div>
          <div className="rd-today-goal num">
            <span>{left ? `목표까지 ${won(left)}` : '목표를 채웠어요'}</span>
            <span>목표 {won(G)}</span>
          </div>
          <button className="rd-cta" style={{ marginTop: 20 }} onClick={salesToday}>
            {st.cnt ? '오늘 판매 이어서 입력' : '오늘 판매 입력하기'}
          </button>

          <div className="rd-quick">
            {(
              [
                ['receipt', '영수증 찍기', openReceipt],
                ['bowl', '메뉴 원가', () => go('/manage')],
                ['wallet', '고정비', () => go('/manage?tab=fix')],
                ['chart', '지표', () => go('/metrics')],
              ] as const
            ).map(([ic, l, on]) => (
              <button key={ic} onClick={on}>
                <span className="tile">
                  <img src={`/icons/3d/${ic}.png`} alt="" width={50} height={50} />
                </span>
                {l}
              </button>
            ))}
          </div>
        </section>

        {start.show ? (
          <Starter />
        ) : (
          <section className="rd-ban" aria-label="우리 가게 소식">
            <div
              className="rd-ban-row"
              ref={banRow}
              onScroll={onBan}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setHold(true)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && setHold(false)}
              onTouchStart={() => setHold(true)}
              onTouchEnd={() => setHold(false)}
              onTouchCancel={() => setHold(false)}
            >
              <button onClick={() => ('sales' in ins.act ? salesToday() : go(ins.act.go))}>
                <small>{ins.k}</small>
                <b>
                  {ins.main}
                  {ins.stats.length > 0 && (
                    <>
                      <br />
                      {ins.stats[0][0]} {ins.stats[0][1]}
                    </>
                  )}
                </b>
                {insMenu?.img ? (
                  <img className="food" src={insMenu.img} width="76" height="76" alt="" />
                ) : (
                  <img className="pet" src="/img/mascot-happy.webp" width="84" height="107" alt="" />
                )}
              </button>
              {tip && (
                <button className="yellow" onClick={() => go('/ledger')}>
                  <small>요일별 매출</small>
                  <b>
                    {tip.best}요일이 제일 바빠요
                    <br />
                    재료를 넉넉히 챙겨요
                  </b>
                  <img className="pet" src="/img/mascot.webp" width="84" height="105" alt="" />
                </button>
              )}
              <button className="blue" onClick={openReceipt}>
                <small>손으로 안 적어도 돼요</small>
                <b>영수증만 찍으면 식자재 단가가 바뀌어요</b>
                <img className="obj" src="/icons/3d/receipt.png" width="88" height="88" alt="" />
              </button>
            </div>
            <div className="rd-dots" aria-hidden="true">
              {Array.from({ length: banners }, (_, i) => (
                <i key={i} className={i === ban ? 'on' : ''} />
              ))}
            </div>
          </section>
        )}

        {start.sale && (
          <>
            <section className="rd-card" aria-labelledby="h-month">
              <button className="rd-more" onClick={() => go('/ledger')}>
                <h2 className="rd-h2" id="h-month">
                  {m + 1}월 우리 가게
                </h2>
                <Icon name="chev" />
              </button>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
                <div className="rd-kv">
                  <span>매출</span>
                  <span>
                    <b className="num">{manN(cur.rev)}만원</b>{' '}
                    <small style={{ fontSize: 12 }}>
                      <RdDelta cur={cur.rev} prev={prev.rev} />
                    </small>
                  </span>
                </div>
                <div className="rd-kv">
                  <span>지출</span>
                  <b className="num">{manN(cur.spend)}만원</b>
                </div>
                <div style={{ height: 1, background: 'var(--rd-line)' }} />
                <div className={'rd-kv total ' + (cur.profit < 0 ? 'neg' : 'pos')}>
                  <span>
                    남은 돈
                    {cur.rev > 0 && <small>{cur.profit < 0 ? '아직 지출이 더 많아요' : '이번 달 벌어둔 돈'}</small>}
                  </span>
                  <b className="num">{manN(profitA)}만원</b>
                </div>
              </div>
              {bep.month && bep.rate != null && (
                <button className="rd-note" style={{ marginTop: 16 }} onClick={() => go('/metrics#mx-bep')}>
                  <span>손익분기점 {manN(bep.month)}만원</span>
                  <b className="num" style={{ color: 'var(--rd-ink)' }}>
                    {Math.round(bep.rate * 100)}% 달성
                  </b>
                </button>
              )}
            </section>

            <section className="rd-card" aria-labelledby="h-7">
              <div className="rd-ch">
                <h2 className="rd-h2" id="h-7">
                  최근 7일 매출
                </h2>
                <span className="rd-aside">단위: 만원</span>
              </div>
              <p className="rd-sub" style={{ margin: '6px 0 0' }}>
                <span className="num">{manN(sum7)}만원</span>
                {prev7 > 0 && (
                  <>
                    {' '}
                    · 그 전 7일보다 <RdDelta cur={sum7} prev={prev7} />
                  </>
                )}
              </p>
              <div
                className="rd-bars"
                role="img"
                aria-label={'최근 7일 매출: ' + B.map((b, i) => `${b.lbl} ${manN(vals[i])}만원`).join(', ')}
              >
                {B.map((b, i) => (
                  <div key={b.keys[0]} className={(b.now ? 'now ' : '') + (!vals[i] ? 'off' : '')}>
                    <span className="v num">{vals[i] ? manN(vals[i]) : isOffDay(S, b.keys[0]) ? '휴무' : '–'}</span>
                    <i style={{ height: Math.max(4, Math.round((vals[i] / mx) * 100)) }} />
                    <span className="l">{b.lbl}</span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {tx.length > 0 && (
          <section className="rd-card" style={{ paddingBottom: 10 }} aria-labelledby="h-tx">
            <div className="rd-ch" style={{ marginBottom: 4 }}>
              <h2 className="rd-h2" id="h-tx">
                최근 거래
              </h2>
              <button className="rd-aside" onClick={() => go('/ledger#sec-mtx')}>
                전체보기
              </button>
            </div>
            <div className="rd-tx">
              {tx.map((x) => (
                <RdTxRow key={x.kind + (x.id ?? x.date)} x={x} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}

/** 첫날 할 일: 세 가지를 마치거나 사흘 이상 입력하면 사라져요 */
function Starter() {
  const S = useStore()
  const { go, open, salesToday } = useUi()
  const s = starter(S)
  const steps: { on: boolean; t: string; d: string; act: () => void }[] = [
    {
      on: s.menu,
      t: S.menus.length ? '메뉴 가격 확인하기' : '첫 메뉴 추가하기',
      d: S.menus.length ? '미리 넣어 둔 가격을 우리 가게 가격으로 바꿔요' : '이름과 가격만 넣으면 돼요',
      act: () => (S.menus.length ? go('/manage') : open({ kind: 'menu' })),
    },
    { on: s.sale, t: '오늘 판매 입력하기', d: '팔린 개수만 넣으면 이익이 나와요', act: salesToday },
    {
      on: s.fixed,
      t: '월세·공과금 넣기',
      d: '얼마를 팔아야 본전인지 알 수 있어요',
      act: () => open({ kind: 'fixed' }),
    },
  ]
  const next = steps.findIndex((x) => !x.on)
  return (
    <section className="rd-card rd-start" aria-labelledby="h-start">
      <div className="rd-ch">
        <h2 className="rd-h2" id="h-start">
          이 세 가지만 하면 준비 끝
        </h2>
        <span className="rd-aside num">{s.done} / 3</span>
      </div>
      <ol>
        {steps.map((x, i) => (
          <li key={x.t} className={x.on ? 'ok' : i === next ? 'next' : ''}>
            <button onClick={x.act}>
              <i aria-hidden="true">{x.on ? <Icon name="check" /> : i + 1}</i>
              <span>
                <b>{x.t}</b>
                <small>{x.on ? '완료했어요' : x.d}</small>
              </span>
              <Icon name="chev" />
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
