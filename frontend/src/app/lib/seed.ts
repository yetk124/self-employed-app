import { DEFAULT_CHANNELS, BIZ_TEMPLATES } from '../data/templates'
import type { AppState, BizKey } from '../types'
import { HISTORY_START, fillMissingHistory } from './calc'

/** 업종 템플릿의 메뉴와 식자재로 시작하는 가게 */
export function createFromTemplate(bizType: BizKey): AppState {
  const template = BIZ_TEMPLATES[bizType]
  return {
    v: 2,
    tpl: bizType,
    settings: { store: template.store, open: '11:00', close: '21:30', notify: false, lastNotified: '', offDays: [] },
    channels: DEFAULT_CHANNELS.map((channel) => ({ ...channel })),
    ings: template.ings.map(([id, name, unit, buyPrice, buyQty]) => ({
      id,
      name,
      unit,
      buyPrice,
      buyQty,
      hist: [{ from: HISTORY_START, buyPrice, buyQty }],
    })),
    menus: template.menus.map(([id, name, price, recipe]) => {
      const toItems = () => recipe.map(([ing, qty]) => ({ ing, qty }))
      return { id, name, price, items: toItems(), hist: [{ from: HISTORY_START, price, items: toItems() }] }
    }),
    sales: {},
    adj: {},
    off: {},
    fixed: [],
    receipts: [],
  }
}

/** 온보딩 전의 빈 가게 */
export function createEmptyStore(): AppState {
  const state = createFromTemplate('hansik')
  return { ...state, tpl: 'etc', settings: { ...state.settings, store: '' }, ings: [], menus: [] }
}

export const boot = fillMissingHistory
