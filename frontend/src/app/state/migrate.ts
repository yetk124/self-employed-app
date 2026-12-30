import { createEmptyStore } from '../lib/seed'
import type { AppState, DaySales, FixedCost, ReceiptRecord } from '../types'

const DELIVERY_CHANNELS = ['baemin', 'coupang']
const REMOVED_KEYS = ['_demoDay', '_filled', '_adjSeed', 'sample', 'demo', 'demoOff', 'filledOn', 'demoOn'] as const

/** 이전 버전에서 저장한 데이터에만 있는 필드 */
type LegacyState = AppState & {
  [key in (typeof REMOVED_KEYS)[number]]?: unknown
} & {
  demo?: { days?: string[]; fixed?: FixedCost['id'][]; receipts?: ReceiptRecord['id'][] }
  settings: AppState['settings'] & { ocrApi?: unknown }
}

/** 이전 버전에서 저장한 데이터를 현재 구조로 바꾼다. */
export function migrate(saved: AppState): AppState {
  const state = saved as LegacyState
  if (state.sample) return { ...createEmptyStore(), user: state.user ?? null }

  state.v = 2
  state.receipts ??= []
  state.fixed ??= []
  state.adj ??= {}
  state.off ??= {}
  state.settings.open ||= '11:00'
  if (!Array.isArray(state.settings.offDays)) state.settings.offDays = []

  removeDemoRecords(state)
  mergeDeliveryIntoTakeout(state)
  REMOVED_KEYS.forEach((key) => delete state[key])
  delete state.settings.ocrApi
  return state
}

function removeDemoRecords(state: LegacyState) {
  const { demo } = state
  if (!demo) return
  demo.days?.forEach((date) => {
    delete state.sales[date]
    delete state.adj[date]
  })
  state.fixed = state.fixed.filter((cost) => !demo.fixed?.includes(cost.id))
  state.receipts = state.receipts.filter((receipt) => !demo.receipts?.includes(receipt.id))
}

/** 2026-10-30 배달 채널을 없애면서 배달 판매 수량을 포장으로 옮긴다. */
function mergeDeliveryIntoTakeout(state: AppState) {
  const channels = state.channels.filter((channel) => !DELIVERY_CHANNELS.includes(channel.id))
  if (channels.length === state.channels.length) return
  if (!channels.some((channel) => channel.id === 'takeout')) {
    channels.push({ id: 'takeout', name: '포장', fee: 0, fixed: 300 })
  }
  state.channels = channels
  Object.values(state.sales)
    .flatMap(Object.values<DaySales[string]>)
    .forEach(moveDeliveryQty)
}

function moveDeliveryQty(byChannel: DaySales[string]) {
  let moved = 0
  for (const channel of DELIVERY_CHANNELS) {
    moved += Number(byChannel[channel]) || 0
    delete byChannel[channel]
  }
  if (moved) byChannel.takeout = (Number(byChannel.takeout) || 0) + moved
}
