import { describe, expect, it } from 'vitest'
import { createFromTemplate } from './seed'
import { parseReceipt, planReceipt, SAMPLE_RECEIPT, toReceiptItems } from './receipt'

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

describe('parseReceipt 품목 줄', () => {
  it.each([
    ['양파 3kg 6,900 2 13,800', { name: '양파', qty: 6000, unit: 'g', amount: 13800 }],
    ['대파(1kg) 3,200 1 3,200', { name: '대파', qty: 1000, unit: 'g', amount: 3200 }],
    ['원두 3,000 3 9,000', { name: '원두', qty: 3, unit: '개', amount: 9000 }],
    ['양파 3키로 6,900', { name: '양파', qty: 3000, unit: 'g', amount: 6900 }],
    ['돼지고기 2근 18,000', { name: '돼지고기', qty: 1200, unit: 'g', amount: 18000 }],
    ['001 양파3kg\n8801234567890 6,900 1 6,900', { name: '양파', qty: 3000, unit: 'g', amount: 6900 }],
  ])('%s', (line, expected) => {
    expect(parseReceipt(`행복마트\n${line}`).items).toEqual([expected])
  })
})

it('이름과 금액이 열별로 떨어져 있으면 짝을 추측하지 않는다', () => {
  const text = '행복마트\n양파 3kg\n두부\n대파 1kg\n6,900\n3,000\n3,200\n합계 13,100'
  expect(parseReceipt(text).items).toEqual([])
})

describe('planReceipt', () => {
  it('기존 식자재는 단가를 갱신하고 없는 식자재는 추가한다', () => {
    const state = createFromTemplate('hansik')
    const plan = planReceipt(state, toReceiptItems(state, parseReceipt(SAMPLE_RECEIPT)), '2026-10-20')

    expect(plan.updated.map((u) => u.ingredient.name)).toEqual(['양파', '대파', '돼지고기 앞다리', '두부'])
    expect(plan.added.map((item) => item.name)).toEqual(['깐마늘'])
    expect(plan.affectedMenus.length).toBeGreaterThan(0)
  })
})

it('주소 줄은 품목으로 읽지 않는다', () => {
  const { items } = parseReceipt('이마트 성수점\n서울 성동구 성수이로 118\n대파 2,980\n합계 2,980')
  expect(items.map((item) => item.name)).toEqual(['대파'])
})
