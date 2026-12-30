/** 리디자인 공용 조각 (rd- 클래스, redesign.css) */
import type { ReactNode } from 'react'
import type { Tx } from '../lib/insights'
import { won } from '../lib/format'
import { useUi } from '../state/ui'
import Icon, { type IconName } from './Icon'

/** 페이지 제목 줄 */
export function RdTop({ title, right }: { title: ReactNode; right?: ReactNode }) {
  return (
    <header className="rd-top">
      <h1 className="rd-h1">{title}</h1>
      {right}
    </header>
  )
}

/** 지난 기간 대비 ▲▼ (오르면 빨강, 내리면 파랑) */
export function RdDelta({
  cur,
  prev,
  unit = '%',
  diff,
}: {
  cur: number
  prev: number
  unit?: '%' | '%p'
  diff?: boolean
}) {
  if (diff) {
    const d = cur - prev
    if (Math.abs(d) < 0.05) return <b className="num">– 0{unit}</b>
    return (
      <b className={(d > 0 ? 'rd-up' : 'rd-down') + ' num'}>{(d > 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(1) + unit}</b>
    )
  }
  if (!(prev > 0)) return null
  const p = Math.round(((cur - prev) / prev) * 100)
  if (p === 0) return <b className="num">– 0%</b>
  return <b className={(p > 0 ? 'rd-up' : 'rd-down') + ' num'}>{(p > 0 ? '▲ ' : '▼ ') + Math.abs(p) + '%'}</b>
}

const TX: Record<Tx['kind'], [string, IconName, boolean]> = {
  sale: ['매출', 'bag', true],
  buy: ['매입', 'cart', false],
  fix: ['고정비', 'bill', false],
}

/** 거래 한 줄. 매출 → 장부 날짜, 매입 → 영수증, 고정비 → 수정 */
export function RdTxRow({ x }: { x: Tx }) {
  const { open, go, setSel } = useUi()
  const [lab, ic, coral] = TX[x.kind]
  const [, mm, dd] = x.date.split('-')
  const onClick = () => {
    if (x.kind === 'fix') open({ kind: 'fixed', id: x.id })
    else if (x.kind === 'sale') {
      setSel(x.date)
      go(`/ledger?d=${x.date}`)
    } else open({ kind: 'rcView', id: x.id! })
  }
  return (
    <button className="rd-row" onClick={onClick}>
      <span className={'rd-ico' + (coral ? ' coral' : '')}>
        <Icon name={ic} />
      </span>
      <span className="grow">
        <span className="t">{x.title}</span>
        <span className="s num">
          {+mm}. {+dd}.{x.time ? ' ' + x.time : ''} · {lab}
          {x.sub ? ' · ' + x.sub : ''}
        </span>
      </span>
      {x.kind === 'buy' ? (
        <span className="v muted num" title="식자재 단가에만 반영돼요. 지출에는 원가로 이미 들어가 있어요.">
          {won(Math.abs(x.amt))}
        </span>
      ) : (
        <span className="v num">
          {x.amt > 0 ? '+' : '−'}
          {won(Math.abs(x.amt))}
        </span>
      )}
    </button>
  )
}

/** 메뉴·식자재 썸네일 */
export function RdThumb({ src, menu, takeout }: { src?: string; menu?: boolean; takeout?: boolean }) {
  return (
    <span className="rd-thumb" aria-hidden="true">
      {src ? (
        <img src={src} alt="" width="52" height="52" />
      ) : menu ? (
        <img className="ph3d" src={takeout ? '/icons/3d/takeout.png' : '/icons/3d/bowl.png'} alt="" width="52" height="52" />
      ) : (
        <Icon name="cam" width={20} height={20} />
      )}
    </span>
  )
}

/** + 아이콘이 들어간 흰 버튼 */
export function RdAddBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="rd-pillbtn" onClick={onClick}>
      <Icon name="plus" />
      {label}
    </button>
  )
}

/** 아래에서 올라오는 창 (설정 화면 안에서 열고 닫아요). 바깥을 누르면 닫혀요. */
export function RdSheet({
  title,
  onClose,
  children,
  foot,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  foot?: ReactNode
}) {
  return (
    <div className="mask" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sh-head">
          <h2>{title}</h2>
          <button className="x" onClick={onClose} aria-label="닫기">
            <Icon name="x" width={20} height={20} />
          </button>
        </div>
        <div className="sh-body">{children}</div>
        {foot && <div className="sh-foot">{foot}</div>}
      </div>
    </div>
  )
}
