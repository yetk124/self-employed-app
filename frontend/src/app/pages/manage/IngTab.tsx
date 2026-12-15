import { useState } from 'react'
import Icon from '../../components/Icon'
import { ingHist, unitPrice } from '../../lib/calc'
import { addD, dk, now } from '../../lib/date'
import { fmtUnit, won } from '../../lib/format'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'

const SRC = { server: '서버 인식', device: '기기 인식', text: '글자 입력' } as const

/** 식자재 (시안 식자재 D): 영수증 카드 → 검색 → 단가 목록 → 최근 영수증 */
export default function IngTab() {
  const S = useStore()
  const { gate, openReceipt } = useUi()
  const [q, setQ] = useState('')
  const since = dk(addD(now(), -14))
  const list = S.ings.filter((g) => !q.trim() || g.name.includes(q.trim()))
  const f = S.receipts.reduce((a, r) => a + (r.fields || 0), 0),
    ed = S.receipts.reduce((a, r) => a + (r.edited || 0), 0)
  return (
    <>
      <button
        className="rd-card"
        style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 18, textAlign: 'left' }}
        onClick={openReceipt}
      >
        <img
          src="/img/mascot-happy.webp"
          width="52"
          height="66"
          alt=""
          style={{ width: 52, height: 'auto', flex: 'none' }}
        />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span
            style={{
              display: 'block',
              fontFamily: 'var(--display)',
              fontWeight: 700,
              fontSize: 16,
              color: 'var(--rd-ink)',
            }}
          >
            영수증으로 단가 바꾸기
          </span>
          <span style={{ display: 'block', fontSize: 12.5, color: 'var(--rd-mut2)', marginTop: 2 }}>
            찍으면 식자재·양·가격을 읽어서 확인 화면을 보여드려요
          </span>
        </span>
        <Icon name="chev" width={20} height={20} style={{ color: 'var(--rd-faint)', flex: 'none' }} />
      </button>

      <label className="rd-search">
        <Icon name="search" width={20} height={20} />
        <input
          aria-label="식자재 검색"
          placeholder="식자재 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          name="ing-q"
          autoComplete="off"
        />
      </label>

      <section className="rd-card tight" aria-label="식자재 목록">
        <div className="rd-ch" style={{ padding: '14px 0 4px', fontSize: 13, color: 'var(--rd-mut)' }}>
          <span>식자재 {list.length}개</span>
          <span>단위당 가격</span>
        </div>
        {list.length ? (
          <div className="rd-list">
            {list.map((g) => {
              const used = S.menus.filter((m) => m.items.some((i) => i.ing === g.id)).length,
                h = ingHist(g),
                last = h[h.length - 1],
                fresh = h.length > 1 && last.from >= since
              return (
                <button key={g.id} className="rd-row" onClick={() => gate({ kind: 'ing', id: g.id })}>
                  <span className="grow">
                    <span className="t" style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 16 }}>
                      {g.name}
                      {fresh && (
                        <span className="rd-badge num">
                          {+last.from.slice(5, 7)}.{+last.from.slice(8)} 변경
                        </span>
                      )}
                    </span>
                    <span className="s num">
                      {won(g.buyPrice)} / {(+g.buyQty).toLocaleString('ko-KR')}
                      {g.unit} · 메뉴 {used}개에 사용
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
                      {fmtUnit(unitPrice(g))}원
                    </b>
                    <span className="rd-aside">1{g.unit}당</span>
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <p className="rd-empty">
            {q ? '찾는 식자재가 없어요.' : '식자재가 없어요. 오른쪽 위 ‘식자재 추가’나 영수증으로 등록하세요.'}
          </p>
        )}
      </section>

      <div className="rd-tip">
        <img src="/img/mascot.webp" width="34" height="44" alt="" style={{ width: 34 }} />
        <p style={{ fontSize: 13 }}>가격을 바꾸면 오늘부터 적용돼요. 지난 장부 이익은 그대로예요.</p>
      </div>

      {S.receipts.length > 0 && (
        <section className="rd-card tight" aria-labelledby="h-rc">
          <div className="rd-ch" style={{ padding: '12px 0 4px' }}>
            <h2 className="rd-h2" id="h-rc">
              최근 영수증
            </h2>
            <span className="rd-aside num">OCR 수정률 {f ? Math.round((ed / f) * 100) : 0}%</span>
          </div>
          <div className="rd-list">
            {S.receipts.slice(0, 10).map((r) => (
              <div key={r.id} className="rd-row">
                <span className="grow">
                  <span className="t">{r.store || '영수증'}</span>
                  <span className="s num">
                    {r.date} · 품목 {r.count}개 반영 · 수정 {r.edited}/{r.fields}칸
                  </span>
                </span>
                <span style={{ textAlign: 'right' }}>
                  <b className="num" style={{ display: 'block', fontSize: 14.5, color: 'var(--rd-ink)' }}>
                    {won(r.total)}
                  </b>
                  <span className="rd-aside">{SRC[r.source] || ''}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
