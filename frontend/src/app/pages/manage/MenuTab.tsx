import { useState, type CSSProperties } from 'react'
import Icon from '../../components/Icon'
import { RdThumb } from '../../components/rd'
import { dayStats, ingHist, menuCost, unitPrice } from '../../lib/calc'
import { addD, dk, keysFrom, now } from '../../lib/date'
import { fmtUnit, manN, won } from '../../lib/format'
import { usePrefs } from '../../lib/prefs'
import { markMenuChecked, starter } from '../../lib/starter'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'

type Sort = 'profit' | 'rate'

/** 메뉴 (시안 관리 E): 요약 → 원가율 경고 → 메뉴별 원가율·이번 달 남긴 돈 → 최근 바뀐 식자재 단가 */
export default function MenuTab() {
  const S = useStore()
  const { open } = useUi()
  const [sort, setSort] = useState<Sort>('profit')
  const [checked, setChecked] = useState(() => starter(S).menu || !starter(S).show)
  const W = usePrefs().costWarn
  const edit = (id: string) => {
    open({ kind: 'menu', id })
  }

  // 이번 달 메뉴별 판매 개수·남긴 돈 (원가·수수료 뺀 금액)
  const t = now(),
    month: Record<string, { n: number; p: number }> = {}
  keysFrom(new Date(t.getFullYear(), t.getMonth(), 1), t).forEach((k) =>
    dayStats(S, k).per.forEach((x) => {
      const a = (month[x.m.id] ??= { n: 0, p: 0 })
      a.n += x.n
      a.p += x.p
    }),
  )
  const rows = S.menus.map((m) => {
    const c = menuCost(S, m)
    return { m, c, rate: m.price ? (c / m.price) * 100 : 0, n: month[m.id]?.n ?? 0, p: month[m.id]?.p ?? 0 }
  })
  rows.sort((a, b) => (sort === 'profit' ? b.p - a.p : b.rate - a.rate))
  const warn = rows.filter((r) => r.rate >= W)
  const worst = warn.slice().sort((a, b) => b.rate - a.rate)[0]
  const avg = rows.length ? rows.reduce((a, r) => a + r.rate, 0) / rows.length : 0
  // 500원 올리면 원가율이 몇 %가 되는지
  const after = worst ? (worst.c / (worst.m.price + 500)) * 100 : 0

  // 최근 30일 안에 단가가 바뀐 식자재
  const since = dk(addD(t, -30)),
    changed = S.ings
      .filter((g) => {
        const h = ingHist(g)
        return h.length > 1 && h[h.length - 1].from >= since
      })
      .map((g) => ({
        g,
        used: S.menus.filter((m) => m.items.some((i) => i.ing === g.id)).length,
        from: ingHist(g).slice(-1)[0].from,
      }))

  if (!S.menus.length)
    return (
      <div className="rd-card rd-blank">
        <img src="/img/mascot.webp" width="96" height="120" alt="" />
        <b>아직 메뉴가 없어요</b>
        <p>이름과 가격만 먼저 넣어도 돼요. 재료는 나중에 채워요.</p>
        <button className="rd-cta" onClick={() => open({ kind: 'menu' })}>
          첫 메뉴 추가하기
        </button>
      </div>
    )

  return (
    <>
      {!checked && (
        <section className="rd-card rd-check" aria-label="메뉴 가격 확인">
          <b>이 가격, 우리 가게와 같나요?</b>
          <p>업종에 맞춰 미리 넣어 둔 예시예요. 메뉴를 눌러 실제 가격으로 바꿔야 이익이 정확해요.</p>
          <button
            className="rd-darkbtn"
            onClick={() => {
              markMenuChecked()
              setChecked(true)
            }}
          >
            가격이 맞아요
          </button>
        </section>
      )}

      <div className="rd-tiles">
        <div className="rd-tile">
          <small>평균 원가율</small>
          <b className="num">{avg.toFixed(1)}%</b>
        </div>
        <div className="rd-tile">
          <small>등록 메뉴</small>
          <b className="num">{rows.length}개</b>
        </div>
        <div className={'rd-tile' + (warn.length ? ' warn' : '')}>
          <small>점검 필요</small>
          <b className="num">{warn.length}개</b>
        </div>
      </div>

      {worst && (
        <section className="rd-card rd-warn">
          <div className="grow">
            <div className="t">
              {worst.m.name} 원가율 {worst.rate.toFixed(1)}%
            </div>
            <p>
              기준 {W}%를 넘었어요. 500원 올리면 <span className="num">{after.toFixed(1)}%</span>가 돼요.
            </p>
            <button className="rd-darkbtn" style={{ marginTop: 10 }} onClick={() => edit(worst.m.id)}>
              가격·레시피 보기
            </button>
          </div>
          <img src="/img/mascot-sad.webp" width="76" height="98" alt="" />
        </section>
      )}

      <section className="rd-card tight" aria-labelledby="h-menus">
        <div className="rd-ch" style={{ paddingTop: 12, alignItems: 'center' }}>
          <h2 className="rd-h2" id="h-menus">
            메뉴 {rows.length}개
          </h2>
          <button className="rd-sortbtn" onClick={() => setSort(sort === 'profit' ? 'rate' : 'profit')}>
            {sort === 'profit' ? '이번 달 많이 남긴 순' : '원가율 높은 순'}
            <Icon name="down" />
          </button>
        </div>
        <div className="rd-list">
          {rows.map(({ m, c, rate, n, p }, i) => (
            <button key={m.id} className="rd-menu" onClick={() => edit(m.id)}>
              <span className="grow">
                <span className="nm">
                  {m.name}
                  {sort === 'profit' && i === 0 && p > 0 && <span className="rd-chip warn">효자 메뉴</span>}
                </span>
                <span className="pr num">{won(m.price)}</span>
                <span className="s num">
                  원가 {won(c)} · <b className={rate >= W ? 'hot' : ''}>{rate.toFixed(1)}%</b>
                </span>
                <span className="s num">
                  {n ? (
                    <>
                      이번 달 {n}개 팔아 <b>{manN(p)}만원</b> 남김
                    </>
                  ) : (
                    '이번 달 판매가 아직 없어요'
                  )}
                </span>
                <span
                  className={'rd-cbar' + (rate >= W ? ' warn' : '')}
                  style={{ '--w': W + '%' } as CSSProperties}
                  aria-hidden="true"
                >
                  <i style={{ width: Math.min(100, rate) + '%' }} />
                </span>
              </span>
              <RdThumb src={m.img} menu />
            </button>
          ))}
        </div>
      </section>
      <p className="rd-foot" style={{ margin: '0 6px' }}>
        막대는 원가율, 세로 선은 {W}% 기준이에요. 남긴 돈은 판매가에서 원가·수수료를 뺀 금액이에요.
      </p>

      {changed.length > 0 && (
        <section className="rd-card tight" aria-labelledby="h-chg">
          <div className="rd-ch" style={{ padding: '12px 0 4px' }}>
            <h2 className="rd-h2" id="h-chg">
              최근 바뀐 식자재 단가
            </h2>
            <span className="rd-aside">최근 30일</span>
          </div>
          <div className="rd-list">
            {changed.map(({ g, used }) => (
              <button key={g.id} className="rd-row" onClick={() => open({ kind: 'ing', id: g.id })}>
                <span className="grow">
                  <span className="t">{g.name}</span>
                </span>
                <span className="rd-aside">메뉴 {used}개에 반영</span>
                <b className="num" style={{ width: 72, textAlign: 'right', fontSize: 14.5, color: 'var(--rd-ink)' }}>
                  {fmtUnit(unitPrice(g))}원/{g.unit}
                </b>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
