import { describe, expect, it } from 'vitest'
import { seed } from './seed'
import { parseReceipt, rcPlan, SAMPLE_RECEIPT, toItems } from './receipt'

describe('parseReceipt', () => {
  const parsed = parseReceipt(SAMPLE_RECEIPT)

  it('날짜, 구매처, 합계를 읽는다', () => {
    expect(parsed).toMatchObject({ date: '2026-10-20', store: '행복식자재마트', total: 44400 })
  })

  it('kg을 g으로 환산하고 합계·부가세 줄은 품목에서 제외한다', () => {
    expect(parsed.items).toHaveLength(5)
    expect(parsed.items[0]).toEqual({ name: '양파', qty: 3000, unit: 'g', amount: 6900 })
    expect(parsed.items[3]).toEqual({ name: '두부', qty: 2, unit: '모', amount: 3000 })
  })
})

describe('rcPlan', () => {
  it('기존 식자재는 단가를 갱신하고 없는 식자재는 추가한다', () => {
    const state = seed('hansik')
    const plan = rcPlan(state, toItems(state, parseReceipt(SAMPLE_RECEIPT)), '2026-10-20')

    expect(plan.upd.map((u) => u.g.name)).toEqual(['양파', '대파', '돼지고기 앞다리', '두부'])
    expect(plan.add.map((item) => item.name)).toEqual(['깐마늘'])
    expect(plan.menus.length).toBeGreaterThan(0)
  })
})
