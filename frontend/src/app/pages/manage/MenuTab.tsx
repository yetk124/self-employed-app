import { useState, type CSSProperties } from 'react'
import { toast } from '@/shared/toast'
import Icon from '../../components/Icon'
import { RdThumb } from '../../components/rd'
import { dayStats, ingHist, menuCost, unitPrice } from '../../lib/calc'
import { addD, dk, keysFrom, now } from '../../lib/date'
import { fmtUnit, manN, won } from '../../lib/format'
import { usePrefs } from '../../lib/prefs'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'

type Sort = 'profit' | 'rate'

/** 메뉴 (시안 관리 E): 요약 → 원가율 경고 → 메뉴별 원가율·이번 달 남긴 돈 → 최근 바뀐 식자재 단가 */
export default function MenuTab() {
  const S = useStore()
  const { gate } = useUi()
  const [sort, setSort] = useState<Sort>('profit')
  const W = usePrefs().costWarn
  const edit = (id: string) => {
    if (!S.ings.length) return toast('식자재를 먼저 등록하세요.')
    gate({ kind: 'menu', id })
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
      <div className="rd-card">
        <p className="rd-empty" style={{ padding: '8px 0 14px' }}>
          아직 메뉴가 없어요. 오른쪽 위 ‘메뉴 추가’로 등록해 보세요.
        </p>
      </div>
    )

  return (
    <>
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
          {rows.map(({ m, c, rate, n, p }) => (
            <button key={m.id} className="rd-menu" onClick={() => edit(m.id)}>
              <span className="hd">
                <RdThumb src={m.img} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="nm">{m.name}</span>
                    <span className={'rd-chip num' + (rate >= W ? ' warn' : '')}>원가율 {rate.toFixed(1)}%</span>
                  </span>
                  <span className="s num" style={{ display: 'block' }}>
                    판매가 {won(m.price)} · 원가 {won(c)}
                  </span>
                </span>
              </span>
              <span className="ft">
                <span
                  className={'rd-cbar' + (rate >= W ? ' warn' : '')}
                  style={{ '--w': W + '%' } as CSSProperties}
                  aria-hidden="true"
                >
                  <i style={{ width: Math.min(100, rate) + '%' }} />
                </span>
                <span className="mt num">
                  이번 달 {n}개 · <b>{manN(p)}만원</b>
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>
      <p className="rd-foot" style={{ margin: '0 6px' }}>
        세로 선은 원가율 {W}% 기준이에요. 남긴 돈은 판매가에서 원가·수수료를 뺀 금액이에요.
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
              <button key={g.id} className="rd-row" onClick={() => gate({ kind: 'ing', id: g.id })}>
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
