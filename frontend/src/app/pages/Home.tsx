import { useEffect, useRef, useState } from 'react'
import Fab from '../components/Fab'
import Icon from '../components/Icon'
import { RdDelta, RdThumb, RdTxRow } from '../components/rd'
import { bepInfo, dayStats, goalOf, isOffDay, monthSum, mxBuckets, mxSum } from '../lib/calc'
import { addD, keysFrom, now, todayKey, WD } from '../lib/date'
import { manN, won } from '../lib/format'
import { alerts, insightMenu, monthTip, txList } from '../lib/insights'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'
import { useCountUp } from '../lib/useCountUp'

/** 홈 (시안 D): 오늘 매출·목표 → 입력 버튼 → 바로가기 → 이번 달 → 최근 7일 → 효자 메뉴 → 최근 거래 */
export default function Home() {
  const S = useStore()
  const { go, open, gate, salesToday, openReceipt, openAuth } = useUi()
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

  // 큰 입력 버튼이 화면 밖으로 나가면 + 버튼 보이기
  const cta = useRef<HTMLButtonElement>(null)
  const [fab, setFab] = useState(false)
  useEffect(() => {
    const on = () => {
      const r = cta.current?.getBoundingClientRect()
      if (r) setFab(!(r.bottom > 8 && r.top < innerHeight - 96))
    }
    on()
    // PC에서는 휴대폰 화면(.app) 안에서 스크롤돼서 capture 로 같이 들어요
    addEventListener('scroll', on, { passive: true, capture: true })
    return () => removeEventListener('scroll', on, { capture: true })
  }, [])

  const off = !st.cnt && isOffDay(S, today)
  const done = st.cnt > 0 && !left
  const revA = useCountUp(st.rev),
    profitA = useCountUp(cur.profit),
    pctA = useCountUp(pct)
  const hr = t.getHours()
  const greet = off
    ? '쉬는 날'
    : hr < 11
      ? '좋은 아침이에요'
      : hr < 15
        ? '점심 장사 화이팅'
        : hr < 21
          ? '저녁 장사 화이팅'
          : '오늘도 수고 많았어요'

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
  const headline = st.cnt ? (
    <>
      오늘 매출 <span className="num">{won(revA)}</span>
      <br />
      {left ? (
        <>
          목표까지 <span className="num">{won(left)}</span> 남았어요
        </>
      ) : (
        '오늘 목표를 채웠어요!'
      )}
    </>
  ) : off ? (
    <>
      오늘은 쉬는 날이에요
      <br />푹 쉬세요
    </>
  ) : (
    <>
      오늘도 화이팅!
      <br />
      영업 끝나면 판매를 입력해 주세요
    </>
  )

  return (
    <>
      <header className="rd-top">
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <img
            src="/img/logo.png"
            width="98"
            height="22"
            style={{ height: 22, width: 'auto' }}
            alt="domain"
            translate="no"
          />
          {!S.user && (
            <button className="rd-pillbtn" style={{ height: 32, fontSize: 12.5 }} onClick={() => openAuth()}>
              로그인하고 저장
            </button>
          )}
        </span>
        <span style={{ display: 'flex' }}>
          <button className="rd-iconbtn" onClick={() => go('/metrics')} aria-label="지표 보기">
            <Icon name="chart" />
          </button>
          <button
            className="rd-iconbtn"
            onClick={() => open({ kind: 'bell' })}
            aria-label={'알림' + (al.length ? ' ' + al.length + '개' : '')}
          >
            <Icon name="bell" />
            {al.length > 0 && <span className="bd" />}
          </button>
        </span>
      </header>

      <div className="rd-stack rd-enter">
        <div className="rd-hello">
          <div className="k">
            {S.settings.store || '우리 가게'} · {m + 1}월 {t.getDate()}일 {WD[t.getDay()]}요일
          </div>
          <div className="rd-greet">{greet}</div>
          <h1>{headline}</h1>
          <button
            className={'rd-mascot' + (done ? ' hop' : '') + (say ? ' poke' : '')}
            key={say?.n ?? 'm'}
            onClick={poke}
            aria-label="강아지 한마디 듣기"
          >
            <img src={st.cnt ? '/img/mascot-happy.webp' : '/img/mascot.webp'} width="66" height="84" alt="" />
            {done && <span className="rd-spark" aria-hidden="true" />}
          </button>
          {say && (
            <span className="rd-bubble" role="status">
              {say.t}
            </span>
          )}
        </div>

        <section className="rd-card" aria-label="오늘 목표">
          <div className="rd-kv" style={{ fontSize: 13 }}>
            <span>하루 목표 {won(G)}</span>
            {done ? (
              <b className="rd-done-chip">목표 달성</b>
            ) : (
              <b className="num" style={{ fontSize: 13 }}>
                {pctA}%
              </b>
            )}
          </div>
          <div className={'rd-prog' + (done ? ' done' : '')} style={{ marginTop: 10 }}>
            <i style={{ width: pct + '%' }} />
          </div>
          <button className="rd-cta" style={{ marginTop: 18 }} ref={cta} onClick={salesToday}>
            <Icon name="plus" />
            오늘 판매 입력하기
          </button>
          <p className="rd-foot" style={{ textAlign: 'center', marginTop: 10 }}>
            영업 끝나고 1분이면 돼요{S.settings.notify ? ` · ${S.settings.close}에 알려드릴게요` : ''}
          </p>
        </section>

        <div className="rd-quick">
          <button onClick={openReceipt}>
            <span className="rd-ico coral">
              <Icon name="cam" />
            </span>
            영수증 찍기
          </button>
          <button onClick={() => gate({ kind: 'fixed' })}>
            <span className="rd-ico">
              <Icon name="bill" />
            </span>
            고정비 입력
          </button>
          <button onClick={() => go('/metrics')}>
            <span className="rd-ico">
              <Icon name="chart" />
            </span>
            지표 보기
          </button>
        </div>

        <section className="rd-card" aria-labelledby="h-month">
          <div className="rd-ch">
            <h2 className="rd-h2" id="h-month">
              {m + 1}월 우리 가게
            </h2>
            <span className="rd-aside">1~{t.getDate()}일</span>
          </div>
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
                남은 돈{cur.rev > 0 && <small>{cur.profit < 0 ? '아직 지출이 더 많아요' : '이번 달 벌어둔 돈'}</small>}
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
          {tip && (
            <div className="rd-tip" style={{ marginTop: 16, padding: '10px 12px', borderRadius: 16 }}>
              <img src="/img/mascot.webp" width="30" height="38" alt="" style={{ width: 30 }} />
              <p style={{ fontSize: 13 }}>
                <b>{tip.best}요일</b>이 제일 바빠요. 재료 넉넉히 챙겨요!
              </p>
            </div>
          )}
        </section>

        <button
          className="rd-card"
          style={{ display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left' }}
          onClick={() => ('sales' in ins.act ? salesToday() : go(ins.act.go))}
        >
          <RdThumb src={insMenu?.img} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: 'var(--rd-mut)' }}>
              <Icon name="spark" width={14} height={14} />
              {ins.k}
            </span>
            <span
              style={{
                display: 'block',
                fontFamily: 'var(--display)',
                fontWeight: 700,
                fontSize: 18,
                color: 'var(--rd-ink)',
                marginTop: 2,
              }}
            >
              {ins.main}
            </span>
            <span style={{ display: 'block', fontSize: 13, color: 'var(--rd-ink2)', marginTop: 2 }}>
              {ins.stats.length ? ins.stats.map(([l, v]) => `${l} ${v}`).join(' · ') : ins.note}
            </span>
          </span>
          <Icon name="chev" width={20} height={20} style={{ color: 'var(--rd-faint)', flex: 'none' }} />
        </button>

        <section className="rd-card" style={{ paddingBottom: 10 }} aria-labelledby="h-tx">
          <div className="rd-ch" style={{ marginBottom: 4 }}>
            <h2 className="rd-h2" id="h-tx">
              최근 거래
            </h2>
            {tx.length > 0 && (
              <button className="rd-aside" onClick={() => go('/ledger#sec-mtx')}>
                전체보기
              </button>
            )}
          </div>
          {tx.length ? (
            <div className="rd-tx">
              {tx.map((x) => (
                <RdTxRow key={x.kind + (x.id ?? x.date)} x={x} />
              ))}
            </div>
          ) : (
            <p className="rd-empty">이번 달 거래가 아직 없어요.</p>
          )}
        </section>
      </div>
      <Fab show={fab} onClick={salesToday} />
    </>
  )
}
