/** 마지막으로 서버와 맞춘 상태(SyncBase)와 현재 상태를 비교해 서버에 보낼 변경 목록을 만든다. */
import { HISTORY_START } from '../lib/calc'
import { findById, upsertById } from '../lib/collection'
import { todayKey } from '../lib/date'
import type { AppState, Channel, FixedCost, Ingredient, Menu, MenuVersion, RecipeItem } from '../types'
import { api, ApiRequestError } from './client'
import type { IdMap, Kind } from './serverId'
import { toPositiveInt } from './storeMapper'

export type SyncBase = Pick<
  AppState,
  'settings' | 'tpl' | 'channels' | 'ings' | 'menus' | 'sales' | 'adj' | 'off' | 'fixed'
>

export interface Change {
  /** 서버에 반영 */
  send: () => Promise<void>
  /** 반영된 내용을 비교 기준에 기록 */
  commit: (base: SyncBase) => void
}

export function toSyncBase(state: AppState): SyncBase {
  const { settings, tpl, channels, ings, menus, sales, adj, off, fixed } = state
  return structuredClone({ settings, tpl, channels, ings, menus, sales, adj, off, fixed })
}

const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

async function create(path: string, body: unknown): Promise<number> {
  const { id } = await api<{ id: number }>(path, { method: 'POST', body })
  return id
}

async function update(path: string, body: unknown): Promise<void> {
  await api(path, { method: 'PUT', body })
}

/** 메뉴는 식자재 id 를, 판매는 메뉴·채널 id 를 참조하므로 순서를 지켜야 한다. */
export function collectChanges(state: AppState, base: SyncBase, ids: IdMap): Change[] {
  return [
    ...settingsChanges(state, base),
    ...state.channels.flatMap((channel) => channelChange(channel, base, ids)),
    ...state.ings.flatMap((ingredient) => ingredientChange(ingredient, base, ids)),
    ...state.menus.flatMap((menu) => menuChange(menu, base, ids)),
    ...state.fixed.flatMap((fixedCost) => fixedCostChange(fixedCost, base, ids)),
    ...salesChanges(state, base, ids),
    ...offDayChanges(state, base),
    ...removals(state, base, ids),
  ]
}

function settingsChanges(state: AppState, base: SyncBase): Change[] {
  const current = state.settings
  const previous = base.settings
  const body: Record<string, unknown> = {}
  if (current.store !== previous.store && current.store.trim()) body.name = current.store.trim()
  if (current.open !== previous.open) body.open_time = current.open
  if (current.close !== previous.close) body.close_time = current.close
  if (String(current.goal ?? '') !== String(previous.goal ?? '')) body.daily_goal = toPositiveInt(current.goal)
  if (String(current.tables ?? '') !== String(previous.tables ?? '')) body.tables = toPositiveInt(current.tables)
  if (!isSame(current.offDays, previous.offDays)) body.off_weekdays = current.offDays
  if (current.notify !== previous.notify) body.notify = current.notify
  if ((current.bizSub ?? '') !== (previous.bizSub ?? '')) body.biz_sub = current.bizSub || null
  if (state.tpl !== base.tpl) body.biz_type = state.tpl
  if (!Object.keys(body).length) return []

  return [
    {
      send: () => update('/settings', body),
      commit: (next) => {
        next.settings = structuredClone(current)
        next.tpl = state.tpl
      },
    },
  ]
}

function channelChange(channel: Channel, base: SyncBase, ids: IdMap): Change[] {
  const isNew = !ids.ch[channel.id]
  if (!isNew && isSame(findById(base.channels, channel.id), channel)) return []
  const body = {
    name: channel.name.trim() || '채널',
    fee_rate: Math.min(100, Math.max(0, Number(channel.fee) || 0)),
    fixed_fee: Math.max(0, Math.round(Number(channel.fixed) || 0)),
  }
  return [
    {
      send: async () => {
        if (isNew) ids.ch[channel.id] = await create('/channels', body)
        else await update(`/channels/${ids.ch[channel.id]}`, body)
      },
      commit: (next) => upsertById(next.channels, structuredClone(channel)),
    },
  ]
}

function ingredientChange(ingredient: Ingredient, base: SyncBase, ids: IdMap): Change[] {
  const previous = findById(base.ings, ingredient.id)
  const isNew = !ids.ing[ingredient.id]
  if (!isNew && isSame(previous, ingredient)) return []

  const { name, unit, buyPrice, buyQty } = ingredient
  const history = ingredient.hist?.length ? ingredient.hist : [{ from: HISTORY_START, buyPrice, buyQty }]
  const send = async () => {
    if (isNew) {
      ids.ing[ingredient.id] = await create('/ingredients', {
        name,
        unit,
        buy_price: Math.max(1, Math.round(history[0].buyPrice)),
        buy_qty: history[0].buyQty > 0 ? history[0].buyQty : 1,
      })
    } else if (previous && (previous.name !== name || previous.unit !== unit)) {
      await update(`/ingredients/${ids.ing[ingredient.id]}`, { name, unit })
    }

    const synced = isNew ? [history[0]] : (previous?.hist ?? [])
    for (const entry of history) {
      const old = synced.find((h) => h.from === entry.from)
      const unchanged = old?.buyPrice === entry.buyPrice && old.buyQty === entry.buyQty
      if (unchanged || !(entry.buyPrice > 0 && entry.buyQty > 0)) continue
      await update(`/ingredients/${ids.ing[ingredient.id]}`, {
        buy_price: Math.round(entry.buyPrice),
        buy_qty: entry.buyQty,
        valid_from: entry.from,
      })
    }
  }
  return [{ send, commit: (next) => upsertById(next.ings, structuredClone(ingredient)) }]
}

function menuChange(menu: Menu, base: SyncBase, ids: IdMap): Change[] {
  const previous = findById(base.menus, menu.id)
  const isNew = !ids.menu[menu.id]
  if (!isNew && isSame(previous, menu)) return []

  const toRecipe = (items: RecipeItem[]) =>
    items
      .filter((item) => ids.ing[item.ing])
      .map((item) => ({ ingredient_id: ids.ing[item.ing], qty: Number(item.qty) }))
  const name = menu.name.trim() || '메뉴'
  const history: MenuVersion[] = menu.hist?.length
    ? menu.hist
    : [{ from: HISTORY_START, price: menu.price, items: menu.items }]
  const send = async () => {
    if (isNew) {
      ids.menu[menu.id] = await create('/menus', {
        name,
        price: Math.max(1, Math.round(history[0].price)),
        recipe: toRecipe(history[0].items),
      })
    } else if (previous && previous.name !== menu.name) {
      await update(`/menus/${ids.menu[menu.id]}`, { name })
    }

    const synced = isNew ? [history[0]] : (previous?.hist ?? [])
    for (const version of history) {
      const old = synced.find((h) => h.from === version.from)
      const unchanged = old?.price === version.price && isSame(old.items, version.items)
      if (unchanged || !(version.price > 0)) continue
      await update(`/menus/${ids.menu[menu.id]}`, {
        price: Math.round(version.price),
        recipe: toRecipe(version.items),
        valid_from: version.from,
      })
    }
  }
  return [{ send, commit: (next) => upsertById(next.menus, structuredClone(menu)) }]
}

function fixedCostChange(fixedCost: FixedCost, base: SyncBase, ids: IdMap): Change[] {
  const name = fixedCost.name.trim()
  if (!(fixedCost.amount > 0 && name && fixedCost.date)) return []
  const isNew = !ids.fixed[fixedCost.id]
  if (!isNew && isSame(findById(base.fixed, fixedCost.id), fixedCost)) return []

  const body = { name: name.slice(0, 30), amount: Math.round(fixedCost.amount), paid_on: fixedCost.date }
  return [
    {
      send: async () => {
        if (isNew) ids.fixed[fixedCost.id] = await create('/fixed-costs', body)
        else await update(`/fixed-costs/${ids.fixed[fixedCost.id]}`, body)
      },
      commit: (next) => upsertById(next.fixed, structuredClone(fixedCost)),
    },
  ]
}

function salesChanges(state: AppState, base: SyncBase, ids: IdMap): Change[] {
  const isCleared = !Object.keys(state.sales).length && !Object.keys(state.adj).length
  if (isCleared && Object.keys(base.sales).length) {
    return [
      {
        send: async () => {
          await api('/sales', { method: 'DELETE' })
        },
        commit: (next) => {
          next.sales = {}
          next.adj = {}
        },
      },
    ]
  }

  const today = todayKey()
  const dates = new Set([state.sales, base.sales, state.adj, base.adj].flatMap(Object.keys))
  return [...dates]
    .sort()
    .filter((date) => date <= today)
    .filter(
      (date) =>
        !isSame(state.sales[date] ?? {}, base.sales[date] ?? {}) ||
        !isSame(state.adj[date] ?? null, base.adj[date] ?? null),
    )
    .map((date) => dailySalesChange(date, state, ids))
}

function dailySalesChange(date: string, state: AppState, ids: IdMap): Change {
  const sales = state.sales[date]
  const adjustment = state.adj[date]
  return {
    // 새 메뉴·채널의 서버 id 는 앞선 변경을 보낸 뒤에 정해지므로 요청 직전에 읽는다
    send: () => {
      const items = Object.entries(sales ?? {}).flatMap(([menuId, byChannel]) =>
        Object.entries(byChannel).map(([channelId, qty]) => ({
          menu_id: ids.menu[menuId],
          channel_id: ids.ch[channelId],
          qty: Math.round(Number(qty)),
        })),
      )
      return update(`/sales/${date}`, {
        items: items.filter((item) => item.menu_id && item.channel_id && item.qty > 0),
        discount: Math.max(0, Math.round(Number(adjustment?.disc ?? 0))),
        refund: Math.max(0, Math.round(Number(adjustment?.ref ?? 0))),
      })
    },
    commit: (next) => {
      if (sales) next.sales[date] = structuredClone(sales)
      else delete next.sales[date]
      if (adjustment) next.adj[date] = { ...adjustment }
      else delete next.adj[date]
    },
  }
}

function offDayChanges(state: AppState, base: SyncBase): Change[] {
  const dates = new Set([...Object.keys(state.off), ...Object.keys(base.off)])
  return [...dates]
    .filter((date) => state.off[date] !== base.off[date])
    .map((date) => {
      const status = state.off[date] ?? null
      return {
        send: () => update(`/off-days/${date}`, { status }),
        commit: (next) => {
          if (status) next.off[date] = status
          else delete next.off[date]
        },
      }
    })
}

/** 메뉴가 쓰는 식자재는 지울 수 없으므로 메뉴부터 지운다. */
function removals(state: AppState, base: SyncBase, ids: IdMap): Change[] {
  return [
    ...removedFrom('menus', 'menu', '/menus'),
    ...removedFrom('ings', 'ing', '/ingredients'),
    ...removedFrom('channels', 'ch', '/channels'),
    ...removedFrom('fixed', 'fixed', '/fixed-costs'),
  ]

  function removedFrom(field: 'menus' | 'ings' | 'channels' | 'fixed', kind: Kind, path: string): Change[] {
    const remaining = new Set(state[field].map((item) => item.id))
    return base[field]
      .filter((item) => !remaining.has(item.id))
      .map(({ id }) => ({
        send: () => remove(kind, path, id),
        commit: (next) => {
          const list: { id: string }[] = next[field]
          list.splice(0, list.length, ...list.filter((item) => item.id !== id))
        },
      }))
  }

  async function remove(kind: Kind, path: string, id: string) {
    const serverId = ids[kind][id]
    if (!serverId) return
    try {
      await api(`${path}/${serverId}`, { method: 'DELETE' })
    } catch (error) {
      // 판매 기록이나 레시피에 쓰여 지울 수 없는 항목은 서버에 남겨 둔다
      const canIgnore = error instanceof ApiRequestError && [400, 404, 409].includes(error.status)
      if (!canIgnore) throw error
    }
    delete ids[kind][id]
  }
}
