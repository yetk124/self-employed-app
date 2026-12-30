import { useState } from 'react'
import Icon from '../../components/Icon'
import { countMenusUsing, lastPriceChange, unitPrice } from '../../lib/calc'
import { monthAndDay, shiftDateKey, todayKey } from '../../lib/date'
import { formatNumber, formatUnitPrice, formatWon } from '../../lib/format'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'
import type { Ingredient, ReceiptRecord } from '../../types'

const RECENT_CHANGE_DAYS = 14
const VISIBLE_RECEIPTS = 10
const SOURCE_LABELS: Record<ReceiptRecord['source'], string> = {
  server: '서버 인식',
  device: '기기 인식',
  text: '글자 입력',
}

const titleStyle = { fontFamily: 'var(--display)', fontWeight: 700, fontSize: 16 }

export default function IngredientTab() {
  const { receipts } = useStore()
  return (
    <>
      <ScanCard />
      <IngredientList />
      <div className="rd-tip">
        <img src="/img/mascot.webp" width="34" height="44" alt="" style={{ width: 34 }} />
        <p style={{ fontSize: 13 }}>가격을 바꾸면 오늘부터 적용돼요. 지난 장부 이익은 그대로예요.</p>
      </div>
      {receipts.length > 0 && <RecentReceipts receipts={receipts} />}
    </>
  )
}

function ScanCard() {
  const { openReceipt } = useUi()
  return (
    <button
      className="rd-card"
      style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 18, textAlign: 'left' }}
      onClick={openReceipt}
    >
      <span className="rd-scan-ic" aria-hidden="true">
        <Icon name="scan" width={28} height={28} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', ...titleStyle, color: 'var(--rd-ink)' }}>영수증 찍어서 단가 바꾸기</span>
        <span style={{ display: 'block', fontSize: 12.5, color: 'var(--rd-mut2)', marginTop: 2 }}>
          찍으면 품목·가격을 자동으로 읽어요
        </span>
      </span>
      <Icon name="chevron" width={20} height={20} style={{ color: 'var(--rd-faint)', flex: 'none' }} />
    </button>
  )
}

function IngredientList() {
  const state = useStore()
  const { open } = useUi()
  const [query, setQuery] = useState('')
  const ingredients = state.ings.filter((ingredient) => ingredient.name.includes(query.trim()))

  return (
    <section className="rd-card tight" style={{ paddingTop: 20 }} aria-label="식자재 목록">
      <label className="rd-search">
        <Icon name="search" width={20} height={20} />
        <input
          aria-label="식자재 검색"
          placeholder="식자재 검색"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          name="ing-q"
          autoComplete="off"
        />
      </label>
      <div className="rd-ch" style={{ padding: '14px 0 4px', fontSize: 13, color: 'var(--rd-mut)' }}>
        <span>식자재 {ingredients.length}개</span>
        <span>단위당 가격</span>
      </div>
      {ingredients.length ? (
        <div className="rd-list">
          {ingredients.map((ingredient) => (
            <IngredientRow key={ingredient.id} ingredient={ingredient} />
          ))}
        </div>
      ) : (
        <div className="rd-blank">
          <img src="/icons/3d/basket.png" alt="" width="96" height="96" />
          <b>{query ? '찾는 식자재가 없어요' : '아직 식자재가 없어요'}</b>
          <p>{query ? '이름을 확인하거나 새로 추가해 주세요.' : '영수증을 찍으면 한 번에 여러 개를 넣을 수 있어요.'}</p>
          <button className="rd-darkbtn" onClick={() => open({ kind: 'ingredient' })}>
            직접 추가하기
          </button>
        </div>
      )}
    </section>
  )
}

function IngredientRow({ ingredient }: { ingredient: Ingredient }) {
  const state = useStore()
  const { open } = useUi()
  const { id, name, unit, buyPrice, buyQty } = ingredient
  const changedOn = lastPriceChange(ingredient)
  const isRecentlyChanged = changedOn && changedOn >= shiftDateKey(todayKey(), -RECENT_CHANGE_DAYS)

  return (
    <button className="rd-row" onClick={() => open({ kind: 'ingredient', id })}>
      <span className="grow">
        <span className="t" style={titleStyle}>
          {name}
          {isRecentlyChanged && (
            <span className="rd-badge num">
              {monthAndDay(changedOn).month}.{monthAndDay(changedOn).day} 변경
            </span>
          )}
        </span>
        <span className="s num">
          {formatWon(buyPrice)} / {formatNumber(buyQty)}
          {unit} · 메뉴 {countMenusUsing(state, id)}개에 사용
        </span>
      </span>
      <span style={{ textAlign: 'right' }}>
        <b className="num" style={{ display: 'block', ...titleStyle, color: 'var(--rd-ink)' }}>
          {formatUnitPrice(unitPrice(ingredient))}원
        </b>
        <span className="rd-aside">1{unit}당</span>
      </span>
    </button>
  )
}

function RecentReceipts({ receipts }: { receipts: ReceiptRecord[] }) {
  const fieldCount = receipts.reduce((sum, receipt) => sum + (receipt.fields || 0), 0)
  const editedCount = receipts.reduce((sum, receipt) => sum + (receipt.edited || 0), 0)
  const editRate = fieldCount ? Math.round((editedCount / fieldCount) * 100) : 0

  return (
    <section className="rd-card tight" aria-labelledby="h-rc">
      <div className="rd-ch" style={{ padding: '12px 0 4px' }}>
        <h2 className="rd-h2" id="h-rc">
          최근 영수증
        </h2>
        <span className="rd-aside num">OCR 수정률 {editRate}%</span>
      </div>
      <div className="rd-list">
        {receipts.slice(0, VISIBLE_RECEIPTS).map((receipt) => (
          <div key={receipt.id} className="rd-row">
            <span className="grow">
              <span className="t">{receipt.store || '영수증'}</span>
              <span className="s num">
                {receipt.date} · 품목 {receipt.count}개 반영 · 수정 {receipt.edited}/{receipt.fields}칸
              </span>
            </span>
            <span style={{ textAlign: 'right' }}>
              <b className="num" style={{ display: 'block', fontSize: 14.5, color: 'var(--rd-ink)' }}>
                {formatWon(receipt.total)}
              </b>
              <span className="rd-aside">{SOURCE_LABELS[receipt.source]}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
