/**
 * 영수증 품목을 식자재 단가에 반영하는 로직.
 * 서버에 연결되면 인식과 매칭은 POST /receipts/parse 가 하고, 체험 모드에서는 붙여넣은 글자를 여기서 읽는다.
 */
import { UNITS } from '../data/templates'
import type { AppState, Ingredient, Menu, ReceiptLine } from '../types'
import {
  HISTORY_START,
  ingredientHistory,
  menuCost,
  menuCostAt,
  addHistory,
  syncCurrentPrice,
  unitPriceAt,
} from './calc'
import { todayKey } from './date'
import { pad, createId } from './format'

export const SAMPLE_RECEIPT = `행복식자재마트
2026-10-20 07:42
양파 3kg 6,900
대파 1kg 3,200
돼지고기 앞다리 2kg 25,800
두부 2모 3,000
깐마늘 500g 5,500
합계 44,400
부가세 4,036
카드승인 44,400`

export interface ParsedReceipt {
  date: string
  store: string
  total: number
  items: (ReceiptLine & { match?: string })[]
  /** 서버가 AI 없이 규칙으로만 읽었는지 */
  isRuleBased?: boolean
}

const DATE_PATTERN = /(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/
/** 표 머리글 (품명 단가 수량 금액) */
const HEADER_PATTERN = /^(?:(?:no|품명|상품명|품목|규격|단가|수량|금액)[\s./|]*)+$/i
const TOTAL_PATTERN = /합계|총액|총\s?금액/
const NON_ITEM_PATTERN =
  /합계|소계|총액|총\s?금액|부가세|과세|면세|카드|승인|거스름|받은|현금|포인트|할인|사업자|대표|전화|tel|주소|영수증|단말기|일시|번호|매출/i
const AMOUNT_PATTERN = /(\d{1,3}(?:,\d{3})+|\d{3,})\s*원?\s*$/
/** 서울 성동구 성수이로 118 같은 주소 줄 */
const ADDRESS_PATTERN = /[가-힣]+(?:시|도|구|군)\s+[가-힣0-9]+(?:로|길|동)(?=\s|\d|$)/
/** 도로명에 숫자가 섞인 주소 (서울시 성동구 아차산로7길 12-3) */
const STREET_PATTERN = /(?:^|\s)[가-힣]+(?:시|구|군)\s(?:.*\s)?[가-힣\d]+(?:로|길|동|리)\s*\d+(?:-\d+)?$/
/** 양파 3kg x2 */
const MULTIPLIER_PATTERN = /[x×*]\s*(\d+)\s*$/i
/** 양파 3kg / 양파 3kg 2 */
const QUANTITY_PATTERN =
  /(\d+(?:\.\d+)?)\s*(kg|키로|킬로|g|그램|ml|l|리터|근|개|입|ea|구|봉|팩|모|장|단)\)?(?:\s+(\d{1,3}))?\s*$/i
/** 양파 3kg 6,900 2 (단가, 수량) */
const PRICE_AND_COUNT_PATTERN = /(?:^|\s)(?:\d{1,3}(?:,\d{3})+|\d{3,})\s+(\d{1,3})$/
const MEAT_PATTERN = /고기|돈육|우육|삼겹|목살|갈비|안심|등심|앞다리|뒷다리|사태|닭/
const LETTER_PATTERN = /\p{L}/u
const MEAT_GEUN_GRAMS = 600
const VEGETABLE_GEUN_GRAMS = 400
const MAX_STORE_NAME_LENGTH = 24

const UNIT_CONVERSIONS: Record<string, { unit: string; factor: number }> = {
  kg: { unit: 'g', factor: 1000 },
  키로: { unit: 'g', factor: 1000 },
  킬로: { unit: 'g', factor: 1000 },
  그램: { unit: 'g', factor: 1 },
  l: { unit: 'ml', factor: 1000 },
  리터: { unit: 'ml', factor: 1000 },
  ea: { unit: '개', factor: 1 },
  구: { unit: '개', factor: 1 },
  입: { unit: '개', factor: 1 },
}

function convertUnit(unit: string, name: string) {
  if (unit === '근') return { unit: 'g', factor: MEAT_PATTERN.test(name) ? MEAT_GEUN_GRAMS : VEGETABLE_GEUN_GRAMS }
  return UNIT_CONVERSIONS[unit] ?? { unit, factor: 1 }
}

const parseAmount = (text: string) => Number(text.replace(/,/g, ''))

function parseItemLine(text: string, amount: number): ReceiptLine | null {
  let rest = text.trim()
  /** 줄 끝에서 찾은 부분을 떼어 낸다. */
  const takeFromEnd = (pattern: RegExp) => {
    const match = rest.match(pattern)
    if (match) rest = rest.slice(0, match.index).trim()
    return match
  }

  let qty = 1
  let unit = '개'
  let count = Number(takeFromEnd(MULTIPLIER_PATTERN)?.[1] ?? 1)
  count *= Number(takeFromEnd(PRICE_AND_COUNT_PATTERN)?.[1] ?? 1)
  const quantity = takeFromEnd(QUANTITY_PATTERN)
  if (quantity) {
    qty = Number(quantity[1])
    unit = quantity[2].toLowerCase()
    count *= Number(quantity[3] ?? 1)
  }

  const conversion = convertUnit(unit, rest)
  const name = rest
    .replace(/\s*\($/, '')
    .replace(/^[\d\s.*#-]+/, '')
    .replace(/[^\p{L}\p{N}\s()·]/gu, '')
    .trim()
  if (!name || amount <= 0) return null
  return { name, qty: Math.round(qty * conversion.factor * count * 100) / 100, unit: conversion.unit, amount }
}

export function parseReceipt(text: string): ParsedReceipt {
  const result: ParsedReceipt = { date: '', store: '', total: 0, items: [] }
  const date = text.match(DATE_PATTERN)
  if (date) result.date = `${date[1]}-${pad(date[2])}-${pad(date[3])}`

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
  /** 이름과 금액이 다른 줄에 있는 영수증의 이름 줄 */
  let pendingName = ''
  let hasHeader = false
  for (const [index, line] of lines.entries()) {
    if (HEADER_PATTERN.test(line)) {
      // 표 머리글 위에 있는 가게 정보 줄은 품목이 아니다
      if (line.includes(' ') && !hasHeader) {
        result.items = []
        pendingName = ''
        hasHeader = true
      }
      continue
    }
    if (ADDRESS_PATTERN.test(line) || STREET_PATTERN.test(line)) continue
    const amount = line.match(AMOUNT_PATTERN)
    if (amount && TOTAL_PATTERN.test(line)) {
      result.total = parseAmount(amount[1])
      continue
    }
    const hasLongNumber = /\d{3,}/.test(line.replace(/,/g, ''))
    if (!result.store && !hasLongNumber && line.length <= MAX_STORE_NAME_LENGTH) {
      result.store = line
      continue
    }
    if (NON_ITEM_PATTERN.test(line)) continue
    if (!amount) {
      if (LETTER_PATTERN.test(line)) pendingName = line
      continue
    }
    let itemText = line.slice(0, amount.index).trim()
    const nextLine = lines[index + 1] ?? ''
    // 금액만 있는 줄이 이어지면 열별로 읽힌 표라서 어느 이름의 금액인지 알 수 없다
    const isColumn = AMOUNT_PATTERN.test(nextLine) && !LETTER_PATTERN.test(nextLine)
    if (pendingName && !isColumn && !LETTER_PATTERN.test(itemText)) {
      const withoutBarcode = itemText.replace(/^\*?\d{8,}\s*/, '')
      itemText = `${pendingName} ${withoutBarcode}`
    }
    const item = parseItemLine(itemText, parseAmount(amount[1]))
    if (item) result.items.push(item)
    pendingName = ''
  }
  return result
}

const normalizeName = (name: string) => name.replace(/\s|\(.*?\)/g, '').toLowerCase()

/** 이름이 같은 식자재, 없으면 한쪽 이름이 다른 쪽을 포함하는 식자재의 id */
export function matchIngredient(state: Pick<AppState, 'ings'>, name: string): string {
  const target = normalizeName(name)
  if (!target) return 'new'
  const candidates = state.ings.map((ingredient) => ({ id: ingredient.id, name: normalizeName(ingredient.name) }))
  const match =
    candidates.find((candidate) => candidate.name === target) ??
    candidates.find((candidate) => target.includes(candidate.name) || candidate.name.includes(target))
  return match?.id ?? 'new'
}

/** 확인 화면의 품목 한 줄 */
export interface ReceiptItem extends ReceiptLine {
  /** 목록 렌더링용 키 */
  key: string
  /** 식자재 id | 'new' | 'skip' */
  match: string
  /** 처음 인식한 값. 고친 칸 표시와 인식 정확도 계산에 쓴다. */
  original: { name: string; qty: number | string; unit: string; amount: number | string }
}

export function toReceiptItems(state: AppState, parsed: ParsedReceipt): ReceiptItem[] {
  return parsed.items.map(({ name, qty, unit, amount, match }) => {
    const line = {
      name,
      qty: Number(qty) || 0,
      unit: UNITS.includes(unit) ? unit : '개',
      amount: Number(amount) || 0,
    }
    return { ...line, key: createId(), match: match ?? matchIngredient(state, name), original: { ...line } }
  })
}

export interface ReceiptPlan {
  /** 단가가 바뀌는 식자재 */
  updated: { item: ReceiptItem; ingredient: Ingredient; before: number; after: number }[]
  /** 새로 추가할 식자재 */
  added: ReceiptItem[]
  skipped: ReceiptItem[]
  /** 단위가 달라 반영할 수 없는 품목 */
  unitMismatched: { item: ReceiptItem; ingredient: Ingredient }[]
  /** 원가가 바뀌는 메뉴 */
  affectedMenus: { menu: Menu; before: number; after: number }[]
  pastImpact: PastImpact | null
  /** 반영 후 식자재 목록 */
  ingredients: Ingredient[]
}

/** 지난 날짜 영수증을 저장할 때 달라지는 장부 이익 */
interface PastImpact {
  days: number
  delta: number
  first: string
  last: string
}

/** 영수증을 저장하면 바뀌는 내용을 미리 계산한다. state 는 고치지 않는다. */
export function planReceipt(state: AppState, items: ReceiptItem[], date: string): ReceiptPlan {
  const ingredients = state.ings.map((ingredient) => ({ ...ingredient, hist: ingredientHistory(ingredient) }))
  const plan: ReceiptPlan = {
    updated: [],
    added: [],
    skipped: [],
    unitMismatched: [],
    affectedMenus: [],
    pastImpact: null,
    ingredients,
  }

  for (const item of items) {
    const buyPrice = Number(item.amount)
    const buyQty = Number(item.qty)
    if (item.match === 'skip' || !item.name.trim() || !(buyQty > 0) || !(buyPrice > 0)) {
      plan.skipped.push(item)
      continue
    }
    const ingredient = ingredients.find(({ id }) => id === item.match)
    if (!ingredient) {
      plan.added.push(item)
      continue
    }
    if (ingredient.unit !== item.unit) {
      plan.unitMismatched.push({ item, ingredient })
      continue
    }
    const before = unitPriceAt(ingredient, date)
    addHistory(ingredient.hist, { from: date, buyPrice, buyQty })
    syncCurrentPrice(ingredient)
    plan.updated.push({ item, ingredient, before, after: buyPrice / buyQty })
  }

  for (const item of plan.added) {
    const price = { buyPrice: Number(item.amount), buyQty: Number(item.qty) }
    ingredients.push({
      id: createId(),
      name: item.name.trim(),
      unit: item.unit as Ingredient['unit'],
      ...price,
      hist: [{ from: HISTORY_START, ...price }],
    })
  }

  if (plan.updated.length) plan.pastImpact = calcPastImpact(state, ingredients, date)
  plan.affectedMenus = state.menus
    .map((menu) => ({ menu, before: menuCost(state, menu), after: menuCost({ ings: ingredients }, menu) }))
    .filter(({ before, after }) => Math.round(after) !== Math.round(before))
  return plan
}

function calcPastImpact(state: AppState, nextIngredients: Ingredient[], from: string): PastImpact | null {
  const today = todayKey()
  const changes = Object.keys(state.sales)
    .filter((date) => date >= from && date < today)
    .sort()
    .map((date) => ({ date, delta: calcProfitChange(state, nextIngredients, date) }))
    .filter(({ delta }) => Math.round(delta))
  if (!changes.length) return null
  return {
    days: changes.length,
    delta: changes.reduce((sum, change) => sum + change.delta, 0),
    first: changes[0].date,
    last: changes[changes.length - 1].date,
  }
}

function calcProfitChange(state: AppState, nextIngredients: Ingredient[], date: string) {
  let change = 0
  for (const [menuId, byChannel] of Object.entries(state.sales[date])) {
    const menu = state.menus.find(({ id }) => id === menuId)
    if (!menu) continue
    const count = Object.values(byChannel).reduce((sum, qty) => sum + (Number(qty) || 0), 0)
    change += (menuCostAt(state, menu, date) - menuCostAt(state, menu, date, nextIngredients)) * count
  }
  return change
}
