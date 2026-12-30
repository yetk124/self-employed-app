import { useState, type CSSProperties } from 'react'
import Icon from '../../components/Icon'
import MenuThumbnail from '../../components/MenuThumbnail'
import { countMenusUsing, lastPriceChange, menuCost, menuSales, periodRange, unitPrice } from '../../lib/calc'
import { classNames } from '../../lib/classNames'
import { shiftDateKey, todayKey } from '../../lib/date'
import { formatManwon, formatUnitPrice, formatWon } from '../../lib/format'
import { usePrefs } from '../../lib/prefs'
import { getStarterProgress, markMenuChecked } from '../../lib/starter'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'
import type { AppState, Menu } from '../../types'

const PRICE_SUGGESTION = 500
const RECENT_CHANGE_DAYS = 30

interface MenuMetrics {
  menu: Menu
  cost: number
  /** 원가율 (%) */
  costRate: number
  monthlyCount: number
  monthlyProfit: number
}

function calcMenuMetrics(state: AppState): MenuMetrics[] {
  const sales = new Map(menuSales(state, periodRange('month').dates).map((item) => [item.menu.id, item]))
  return state.menus.map((menu) => {
    const cost = menuCost(state, menu)
    return {
      menu,
      cost,
      costRate: menu.price ? (cost / menu.price) * 100 : 0,
      monthlyCount: sales.get(menu.id)?.count ?? 0,
      monthlyProfit: sales.get(menu.id)?.profit ?? 0,
    }
  })
}

export default function MenuTab() {
  const state = useStore()
  const { open } = useUi()
  const { costWarn } = usePrefs()

  if (!state.menus.length) {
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
  }

  const menus = calcMenuMetrics(state)
  const costlyMenus = menus.filter((item) => item.costRate >= costWarn).sort((a, b) => b.costRate - a.costRate)
  const averageCostRate = menus.reduce((sum, item) => sum + item.costRate, 0) / menus.length
  return (
    <>
      <PriceCheckCard />
      <div className="rd-tiles">
        <div className="rd-tile">
          <small>평균 원가율</small>
          <b className="num">{averageCostRate.toFixed(1)}%</b>
        </div>
        <div className="rd-tile">
          <small>등록 메뉴</small>
          <b className="num">{menus.length}개</b>
        </div>
        <div className={classNames('rd-tile', costlyMenus.length > 0 && 'warn')}>
          <small>점검 필요</small>
          <b className="num">{costlyMenus.length}개</b>
        </div>
      </div>
      {costlyMenus.length > 0 && <CostWarning item={costlyMenus[0]} limit={costWarn} />}
      <MenuList menus={menus} limit={costWarn} />
      <p className="rd-foot" style={{ margin: '0 6px' }}>
        막대는 원가율, 세로 선은 {costWarn}% 기준이에요. 남긴 돈은 판매가에서 원가·수수료를 뺀 금액이에요.
      </p>
      <ChangedPrices />
    </>
  )
}

/** 템플릿으로 채운 예시 가격을 확인하도록 안내한다. */
function PriceCheckCard() {
  const state = useStore()
  const [isVisible, setIsVisible] = useState(() => {
    const progress = getStarterProgress(state)
    return progress.isVisible && !progress.menu
  })
  if (!isVisible) return null
  return (
    <section className="rd-card rd-check" aria-label="메뉴 가격 확인">
      <b>이 가격, 우리 가게와 같나요?</b>
      <p>업종에 맞춰 미리 넣어 둔 예시예요. 메뉴를 눌러 실제 가격으로 바꿔야 이익이 정확해요.</p>
      <button
        className="rd-darkbtn"
        onClick={() => {
          markMenuChecked()
          setIsVisible(false)
        }}
      >
        가격이 맞아요
      </button>
    </section>
  )
}

function CostWarning({ item, limit }: { item: MenuMetrics; limit: number }) {
  const { open } = useUi()
  const { menu, cost, costRate } = item
  const rateAfterRaise = (cost / (menu.price + PRICE_SUGGESTION)) * 100
  return (
    <section className="rd-card rd-warn">
      <div className="grow">
        <div className="t">
          {menu.name} 원가율 {costRate.toFixed(1)}%
        </div>
        <p>
          기준 {limit}%를 넘었어요. {PRICE_SUGGESTION}원 올리면{' '}
          <span className="num">{rateAfterRaise.toFixed(1)}%</span>가 돼요.
        </p>
        <button className="rd-darkbtn" style={{ marginTop: 10 }} onClick={() => open({ kind: 'menu', id: menu.id })}>
          가격·레시피 보기
        </button>
      </div>
      <img src="/img/mascot-sad.webp" width="76" height="98" alt="" />
    </section>
  )
}

const SORT_OPTIONS = [
  { value: 'monthlyProfit', label: '이번 달 많이 남긴 순' },
  { value: 'costRate', label: '원가율 높은 순' },
] as const

type SortKey = (typeof SORT_OPTIONS)[number]['value']

function SortMenu({ value, onChange }: { value: SortKey; onChange: (value: SortKey) => void }) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <div className="rd-sort" onKeyDown={(event) => event.key === 'Escape' && setIsOpen(false)}>
      <button className="rd-sortbtn" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        {SORT_OPTIONS.find((option) => option.value === value)?.label}
        <Icon name="chevronDown" />
      </button>
      {isOpen && (
        <>
          <div className="rd-sort-back" onClick={() => setIsOpen(false)} />
          <ul className="rd-sort-menu">
            {SORT_OPTIONS.map((option) => (
              <li key={option.value}>
                <button
                  aria-pressed={option.value === value}
                  onClick={() => {
                    onChange(option.value)
                    setIsOpen(false)
                  }}
                >
                  {option.label}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function MenuList({ menus, limit }: { menus: MenuMetrics[]; limit: number }) {
  const [sortBy, setSortBy] = useState<SortKey>('monthlyProfit')
  const isProfitOrder = sortBy === 'monthlyProfit'
  const sorted = [...menus].sort((a, b) => b[sortBy] - a[sortBy])

  return (
    <section className="rd-card tight" aria-labelledby="h-menus">
      <div className="rd-ch" style={{ paddingTop: 12, alignItems: 'center' }}>
        <h2 className="rd-h2" id="h-menus">
          메뉴 {menus.length}개
        </h2>
        <SortMenu value={sortBy} onChange={setSortBy} />
      </div>
      <div className="rd-list">
        {sorted.map((item, index) => (
          <MenuRow
            key={item.menu.id}
            item={item}
            limit={limit}
            isBest={isProfitOrder && index === 0 && item.monthlyProfit > 0}
          />
        ))}
      </div>
    </section>
  )
}

function MenuRow({ item, limit, isBest }: { item: MenuMetrics; limit: number; isBest: boolean }) {
  const { open } = useUi()
  const { menu, cost, costRate, monthlyCount, monthlyProfit } = item
  const isCostly = costRate >= limit
  return (
    <button className="rd-menu" onClick={() => open({ kind: 'menu', id: menu.id })}>
      <span className="grow">
        <span className="nm">
          {menu.name}
          {isBest && <span className="rd-chip warn">효자 메뉴</span>}
        </span>
        <span className="pr num">{formatWon(menu.price)}</span>
        <span className="s num">
          원가 {formatWon(cost)} · <b className={isCostly ? 'hot' : ''}>{costRate.toFixed(1)}%</b>
        </span>
        <span className="s num">
          {monthlyCount ? (
            <>
              이번 달 {monthlyCount}개 팔아 <b>{formatManwon(monthlyProfit)}만원</b> 남김
            </>
          ) : (
            '이번 달 판매가 아직 없어요'
          )}
        </span>
        <span
          className={classNames('rd-cbar', isCostly && 'warn')}
          style={{ '--w': `${limit}%` } as CSSProperties}
          aria-hidden="true"
        >
          <i style={{ width: `${Math.min(100, costRate)}%` }} />
        </span>
      </span>
      <MenuThumbnail src={menu.img} />
    </button>
  )
}

function ChangedPrices() {
  const state = useStore()
  const { open } = useUi()
  const since = shiftDateKey(todayKey(), -RECENT_CHANGE_DAYS)
  const changed = state.ings.filter((ingredient) => (lastPriceChange(ingredient) ?? '') >= since)
  if (!changed.length) return null
  return (
    <section className="rd-card tight" aria-labelledby="h-chg">
      <div className="rd-ch" style={{ padding: '12px 0 4px' }}>
        <h2 className="rd-h2" id="h-chg">
          최근 바뀐 식자재 단가
        </h2>
        <span className="rd-aside">최근 {RECENT_CHANGE_DAYS}일</span>
      </div>
      <div className="rd-list">
        {changed.map((ingredient) => (
          <button
            key={ingredient.id}
            className="rd-row"
            onClick={() => open({ kind: 'ingredient', id: ingredient.id })}
          >
            <span className="grow">
              <span className="t">{ingredient.name}</span>
            </span>
            <span className="rd-aside">메뉴 {countMenusUsing(state, ingredient.id)}개에 반영</span>
            <b className="num" style={{ width: 72, textAlign: 'right', fontSize: 14.5, color: 'var(--rd-ink)' }}>
              {formatUnitPrice(unitPrice(ingredient))}원/{ingredient.unit}
            </b>
          </button>
        ))}
      </div>
    </section>
  )
}
