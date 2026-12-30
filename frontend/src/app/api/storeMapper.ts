/** 서버 응답(snake_case)과 앱 데이터(AppState) 사이의 변환 */
import { HISTORY_START } from '../lib/calc'
import { todayKey } from '../lib/date'
import type { AppState, Channel, DaySales, RecipeItem, Unit } from '../types'
import type { StateDto } from '../types/api'
import { emptyIdMap, type IdMap } from './serverId'

const ingredientKey = (id: number | string) => `g${id}`
const menuKey = (id: number | string) => `m${id}`
const fixedCostKey = (id: number) => `f${id}`

/** 홀·포장은 앱 전체에서 'hall', 'takeout' 으로 참조하므로 고정된 key 를 쓴다. */
const CHANNEL_KEYS: Record<string, string> = { 홀: 'hall', 포장: 'takeout' }

function toChannels(rows: StateDto['channels']) {
  const keyById = new Map<number, string>()
  const channels: Channel[] = []
  for (const row of rows) {
    const reserved = CHANNEL_KEYS[row.name]
    const id = reserved && !channels.some((c) => c.id === reserved) ? reserved : `c${row.id}`
    keyById.set(row.id, id)
    channels.push({ id, name: row.name, fee: row.fee_rate, fixed: row.fixed_fee })
  }
  return { channels, keyById }
}

const toRecipe = (rows: { ingredient_id: number; qty: number }[]): RecipeItem[] =>
  rows.map((row) => ({ ing: ingredientKey(row.ingredient_id), qty: row.qty }))

function toSales(rows: StateDto['sales'], channelKeyById: Map<number, string>): AppState['sales'] {
  const sales: AppState['sales'] = {}
  for (const [date, byMenu] of Object.entries(rows)) {
    const day: DaySales = {}
    for (const [menuId, byChannel] of Object.entries(byMenu)) {
      const quantities: Record<string, number> = {}
      for (const [channelId, qty] of Object.entries(byChannel)) {
        const key = channelKeyById.get(Number(channelId))
        if (key) quantities[key] = qty
      }
      day[menuKey(menuId)] = quantities
    }
    sales[date] = day
  }
  return sales
}

function buildIdMap(dto: StateDto, channelKeyById: Map<number, string>): IdMap {
  const map = emptyIdMap()
  channelKeyById.forEach((key, id) => (map.ch[key] = id))
  dto.ingredients.forEach(({ id }) => (map.ing[ingredientKey(id)] = id))
  dto.menus.forEach(({ id }) => (map.menu[menuKey(id)] = id))
  dto.fixed_costs.forEach(({ id }) => (map.fixed[fixedCostKey(id)] = id))
  return map
}

/** 서버 데이터로 앱 데이터를 만든다. 로그인 정보처럼 서버에 없는 값은 current 에서 가져온다. */
export function toAppState(dto: StateDto, current: AppState): { state: AppState; idMap: IdMap } {
  const { channels, keyById } = toChannels(dto.channels)
  const { settings } = dto
  const state: AppState = {
    ...current,
    tpl: (settings.biz_type as AppState['tpl']) || current.tpl,
    settings: {
      ...current.settings,
      store: settings.name,
      open: settings.open_time,
      close: settings.close_time,
      goal: settings.daily_goal ?? '',
      tables: settings.tables ?? '',
      offDays: settings.off_weekdays ?? [],
      notify: settings.notify,
      ...(settings.biz_sub ? { bizSub: settings.biz_sub } : {}),
    },
    channels,
    ings: dto.ingredients.map((row) => ({
      id: ingredientKey(row.id),
      name: row.name,
      unit: row.unit as Unit,
      buyPrice: row.buy_price,
      buyQty: row.buy_qty,
      hist: row.history.length
        ? row.history.map((h) => ({ from: h.from, buyPrice: h.buy_price, buyQty: h.buy_qty }))
        : [{ from: HISTORY_START, buyPrice: row.buy_price, buyQty: row.buy_qty }],
      ...(row.image_url ? { img: row.image_url } : {}),
    })),
    menus: dto.menus.map((row) => ({
      id: menuKey(row.id),
      name: row.name,
      price: row.price,
      items: toRecipe(row.recipe),
      hist: row.history.length
        ? row.history.map((h) => ({ from: h.from, price: h.price, items: toRecipe(h.recipe) }))
        : [{ from: HISTORY_START, price: row.price, items: toRecipe(row.recipe) }],
      ...(row.image_url ? { img: row.image_url } : {}),
    })),
    sales: toSales(dto.sales, keyById),
    adj: Object.fromEntries(dto.adjustments.map((a) => [a.date, { disc: a.discount, ref: a.refund }])),
    off: Object.fromEntries(dto.off_days.map((o) => [o.date, o.status])),
    fixed: dto.fixed_costs.map((f) => ({ id: fixedCostKey(f.id), name: f.name, amount: f.amount, date: f.paid_on })),
    receipts: dto.receipts.map((r) => ({
      id: `r${r.id}`,
      date: r.purchased_at,
      store: r.vendor,
      total: r.total,
      count: r.count,
      fields: r.fields_total,
      edited: r.fields_edited,
      source: r.ocr_source === 'server' ? 'server' : 'text',
      items: (r.items ?? []).map(({ name, qty, unit, amount }) => ({ name, qty, unit, amount })),
    })),
    onboarded: true,
  }
  return { state, idMap: buildIdMap(dto, keyById) }
}

/** 설정 입력칸의 값(빈 문자열 가능) → 양의 정수 또는 null */
export function toPositiveInt(value: number | string | undefined): number | null {
  const number = Number(value ?? '')
  return number > 0 ? Math.round(number) : null
}

/** 기기 데이터 → POST /import 요청 */
export function toImportRequest(state: AppState) {
  const { settings } = state
  const today = todayKey()
  const toImportRecipe = (items: RecipeItem[]) => items.map((item) => ({ ingredient: item.ing, qty: Number(item.qty) }))

  return {
    store: {
      name: settings.store || '내 가게',
      biz_type: state.tpl,
      biz_sub: settings.bizSub ?? null,
      open_time: settings.open,
      close_time: settings.close,
      use_template: false,
    },
    channels: state.channels.map((channel) => ({
      key: channel.id,
      name: channel.name,
      fee_rate: Number(channel.fee) || 0,
      fixed_fee: Math.round(Number(channel.fixed) || 0),
    })),
    ingredients: state.ings.map((ingredient) => ({
      key: ingredient.id,
      name: ingredient.name,
      unit: ingredient.unit,
      buy_price: Math.round(ingredient.buyPrice),
      buy_qty: ingredient.buyQty,
      history: (ingredient.hist ?? []).map((h) => ({
        from: h.from,
        buy_price: Math.round(h.buyPrice),
        buy_qty: h.buyQty,
      })),
    })),
    menus: state.menus.map((menu) => ({
      key: menu.id,
      name: menu.name,
      price: Math.round(menu.price),
      recipe: toImportRecipe(menu.items),
      history: (menu.hist ?? []).map((h) => ({
        from: h.from,
        price: Math.round(h.price),
        recipe: toImportRecipe(h.items),
      })),
    })),
    sales: Object.entries(state.sales)
      .filter(([date]) => date <= today)
      .flatMap(([date, day]) =>
        Object.entries(day).flatMap(([menu, byChannel]) =>
          Object.entries(byChannel).map(([channel, qty]) => ({ date, menu, channel, qty: Number(qty) || 0 })),
        ),
      ),
    adjustments: Object.entries(state.adj).map(([date, adjustment]) => ({
      date,
      discount: Number(adjustment.disc) || 0,
      refund: Number(adjustment.ref) || 0,
    })),
    off_days: Object.entries(state.off).map(([date, status]) => ({ date, status })),
    fixed_costs: state.fixed
      .filter((f) => f.amount > 0 && f.name)
      .map((f) => ({ name: f.name, amount: Math.round(f.amount), paid_on: f.date })),
    daily_goal: toPositiveInt(settings.goal),
    tables: toPositiveInt(settings.tables),
    off_weekdays: settings.offDays,
  }
}
