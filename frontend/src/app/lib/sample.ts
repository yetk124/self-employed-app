/** 화면 확인용 예시 데이터. 서버에 연결된 계정에서는 쓰지 않는다. */
import type { AppState, DaySales } from '../types'
import { addHistory, syncCurrentPrice } from './calc'
import { addDays, toDateKey, startOfToday } from './date'
import { createFromTemplate } from './seed'

const SALES_DAYS = 60
/** 오늘은 아직 영업 중이므로 하루 판매의 일부만 넣는다 */
const TODAY_PROGRESS = 0.45

const SUNDAY = 0
const WEEKDAY_BOOST: Record<number, number> = { 3: 0.75, 5: 1.3, 6: 1.3 }

const MENU_IMAGES: Record<string, string> = {
  김치찌개: '/img/menu-kjj.webp',
  된장찌개: '/img/menu-djj.webp',
  제육볶음: '/img/menu-jeyuk.webp',
  계란말이: '/img/menu-egg.webp',
}

const FIXED_COSTS = [
  { name: '월세', day: 1, thisMonth: 1_800_000, lastMonth: 1_800_000 },
  { name: '전기·가스', day: 5, thisMonth: 420_000, lastMonth: 378_000 },
  { name: '알바비', day: 10, thisMonth: 1_350_000, lastMonth: 1_350_000 },
]

const PURCHASES = [
  { id: 'scallion', name: '대파', buyPrice: 3600, buyQty: 1000 },
  { id: 'onion', name: '양파', buyPrice: 5000, buyQty: 3000 },
  { id: 'pork', name: '돼지고기 앞다리', buyPrice: 13900, buyQty: 1000 },
]

/** 항상 같은 예시가 나오도록 시드를 고정한 난수 (mulberry32) */
function createRandom(seedValue: number) {
  let state = seedValue
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createSampleStore(keep?: Pick<AppState, 'user'>): AppState {
  const base = createFromTemplate('hansik')
  const state: AppState = {
    ...base,
    user: keep?.user ?? null,
    onboarded: true,
    ocrGuideSeen: true,
    settings: { ...base.settings, store: '예시 한식당', goal: 600_000, tables: 8, notify: true, offDays: [SUNDAY] },
    menus: base.menus.map((menu) => (MENU_IMAGES[menu.name] ? { ...menu, img: MENU_IMAGES[menu.name] } : menu)),
  }
  addSales(state)
  addFixedCosts(state)
  addReceipt(state)
  return state
}

function addSales(state: AppState) {
  const random = createRandom(20261215)
  const today = startOfToday()
  for (let daysAgo = SALES_DAYS; daysAgo >= 0; daysAgo--) {
    const date = addDays(today, -daysAgo)
    if (date.getDay() === SUNDAY) continue
    const scale = (WEEKDAY_BOOST[date.getDay()] ?? 1) * (daysAgo === 0 ? TODAY_PROGRESS : 1)
    const day: DaySales = {}
    for (const menu of state.menus) {
      const hall = Math.round((10 + random() * 18) * scale)
      const takeout = Math.round(random() * 7 * scale)
      if (hall + takeout) day[menu.id] = { hall, takeout }
    }
    state.sales[toDateKey(date)] = day
    if (random() < 0.18) {
      state.adj[toDateKey(date)] = { disc: Math.round(random() * 3 + 1) * 5000, ref: random() < 0.2 ? 9000 : 0 }
    }
  }
}

function addFixedCosts(state: AppState) {
  const today = startOfToday()
  for (const monthOffset of [-1, 0]) {
    FIXED_COSTS.forEach((cost, index) => {
      const date = new Date(today.getFullYear(), today.getMonth() + monthOffset, cost.day)
      if (date > today) return
      state.fixed.push({
        id: `sf${monthOffset + 1}${index}`,
        name: cost.name,
        amount: monthOffset ? cost.lastMonth : cost.thisMonth,
        date: toDateKey(date),
      })
    })
  }
}

function addReceipt(state: AppState) {
  const date = toDateKey(addDays(startOfToday(), -3))
  for (const { id, buyPrice, buyQty } of PURCHASES) {
    const ingredient = state.ings.find((item) => item.id === id)
    if (!ingredient?.hist) continue
    addHistory(ingredient.hist, { from: date, buyPrice, buyQty })
    syncCurrentPrice(ingredient)
  }
  state.receipts = [
    {
      id: 'sr1',
      date,
      store: '예시마트',
      total: PURCHASES.reduce((sum, item) => sum + item.buyPrice, 0),
      count: PURCHASES.length,
      fields: 12,
      edited: 1,
      source: 'server',
      savedAt: date,
      items: PURCHASES.map(({ name, buyPrice, buyQty }) => ({
        name,
        qty: buyQty / 1000,
        unit: 'kg',
        amount: buyPrice,
      })),
    },
  ]
}
