import { describe, expect, it } from 'vitest'
import {
  breakEven,
  channelMargin,
  dayStats,
  isOffDay,
  menuCost,
  addHistory,
  syncCurrentPrice,
  toggleOffDay,
  unitPrice,
} from './calc'
import { createFromTemplate } from './seed'

const DATE = '2026-01-05'

function kimchiStew(state = createFromTemplate('hansik')) {
  return { state, menu: state.menus.find((m) => m.id === 'kjj')! }
}

describe('원가와 마진', () => {
  it('산 양이 0이면 단가를 0으로 본다', () => {
    expect(unitPrice({ buyPrice: 13000, buyQty: 1000 })).toBe(13)
    expect(unitPrice({ buyPrice: 1000, buyQty: 0 })).toBe(0)
  })

  it('채널 마진은 판매가에서 원가, 수수료, 개당 비용을 뺀 값이다', () => {
    const { state, menu } = kimchiStew()
    const channel = { id: 'delivery', name: '배달', fee: 10, fixed: 300 }
    expect(channelMargin(state, menu, channel)).toBeCloseTo(menu.price - menuCost(state, menu) - menu.price * 0.1 - 300)
  })
})

describe('dayStats', () => {
  it('할인과 환불을 뺀 금액을 매출로 집계한다', () => {
    const { state, menu } = kimchiStew()
    state.sales[DATE] = { kjj: { hall: 2, takeout: 1 } }
    state.adj[DATE] = { disc: 1000, ref: 500 }

    const stats = dayStats(state, DATE)
    expect(stats.count).toBe(3)
    expect(stats.gross).toBe(menu.price * 3)
    expect(stats.revenue).toBe(menu.price * 3 - 1500)
    expect(stats.fee).toBe(300)
    expect(stats.profit).toBeCloseTo(stats.revenue - stats.cost - stats.fee)
  })

  it('단가가 바뀌어도 이전 날짜의 이익은 그대로다', () => {
    const { state } = kimchiStew()
    state.sales[DATE] = { kjj: { hall: 10 } }
    const before = dayStats(state, DATE).profit

    const kimchi = state.ings.find((g) => g.id === 'kimchi')!
    addHistory(kimchi.hist!, { from: '2026-02-01', buyPrice: 60000, buyQty: 10000 })
    syncCurrentPrice(kimchi)
    state.sales['2026-02-02'] = { kjj: { hall: 10 } }

    expect(dayStats(state, DATE).profit).toBe(before)
    expect(dayStats(state, '2026-02-02').profit).toBeLessThan(before)
  })
})

describe('휴무일', () => {
  it('정기 휴무 요일도 하루만 영업으로 바꿀 수 있다', () => {
    const state = createFromTemplate('hansik')
    state.settings.offDays = [1] // 2026-01-05는 월요일
    expect(isOffDay(state, DATE)).toBe(true)
    toggleOffDay(state, DATE)
    expect(isOffDay(state, DATE)).toBe(false)
    toggleOffDay(state, DATE)
    expect(isOffDay(state, DATE)).toBe(true)
    expect(state.off).toEqual({})
  })
})

describe('breakEven', () => {
  it('고정비나 판매가 없으면 손익분기점을 계산하지 않는다', () => {
    expect(breakEven(createFromTemplate('hansik'))).toMatchObject({ target: null })
  })
})
