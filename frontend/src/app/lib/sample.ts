/**
 * 화면 확인용 예시 데이터 (테스트용).
 * 한식 템플릿 + 최근 두 달 판매·할인·고정비·영수증·단가 변경을 기기 저장소에만 넣어요.
 * 서버와 연결된 계정에서는 쓰지 않아요 (설정에서 버튼이 숨겨지고, ?sample 은 개발 모드에서만 동작).
 */
import type { AppState } from '../types'
import { pushHist, syncIng } from './calc'
import { addD, dk, mulberry, now } from './date'
import { seed } from './seed'

/** 메뉴 이름 → 앱에 들어 있는 사진 */
const IMG: Record<string, string> = {
  김치찌개: '/img/menu-kjj.webp',
  된장찌개: '/img/menu-djj.webp',
  제육볶음: '/img/menu-jeyuk.webp',
  계란말이: '/img/menu-egg.webp',
}

export function makeSample(keep?: Pick<AppState, 'user'>): AppState {
  const S = seed('hansik')
  const t = now(),
    today = new Date(t.getFullYear(), t.getMonth(), t.getDate()),
    rnd = mulberry(20261215)
  S.user = keep?.user ?? null
  S.onboarded = true
  S.settings = { ...S.settings, store: '예시 한식당', goal: 600000, tables: 8, notify: true, offDays: [0] }
  S.menus.forEach((m) => {
    if (IMG[m.name]) m.img = IMG[m.name]
  })

  // 최근 60일 판매 (일요일 휴무). 주말·금요일은 조금 더 많이
  for (let b = 60; b >= 0; b--) {
    const d = addD(today, -b)
    if (d.getDay() === 0) continue
    const k = dk(d),
      boost = d.getDay() === 5 || d.getDay() === 6 ? 1.3 : d.getDay() === 3 ? 0.75 : 1,
      part = b === 0 ? 0.45 : 1 // 오늘은 아직 영업 중
    const day: Record<string, Record<string, number>> = {}
    S.menus.forEach((m) => {
      const hall = Math.round((10 + rnd() * 18) * boost * part),
        takeout = Math.round(rnd() * 7 * boost * part)
      if (hall + takeout) day[m.id] = { hall, takeout }
    })
    S.sales[k] = day
    if (rnd() < 0.18) S.adj[k] = { disc: Math.round(rnd() * 3 + 1) * 5000, ref: rnd() < 0.2 ? 9000 : 0 }
  }

  // 고정비: 이번 달·지난달 (오늘까지 낸 것만)
  const fixedRows: [string, number, number][] = [
    ['월세', 1800000, 1],
    ['전기·가스', 420000, 5],
    ['알바비', 1350000, 10],
  ]
  ;[-1, 0].forEach((dm) => {
    const base = new Date(today.getFullYear(), today.getMonth() + dm, 1)
    fixedRows.forEach(([name, amount, day], i) => {
      const d = new Date(base.getFullYear(), base.getMonth(), day)
      if (d > today) return
      S.fixed.push({
        id: `sf${dm + 1}${i}`,
        name,
        amount: dm ? Math.round(amount * (i === 1 ? 0.9 : 1)) : amount,
        date: dk(d),
      })
    })
  })

  // 3일 전 장 본 영수증 → 대파·양파·돼지고기 단가가 바뀜
  const rd = dk(addD(today, -3))
  const up: [string, number, number][] = [
    ['scallion', 3600, 1000],
    ['onion', 5000, 3000],
    ['pork', 13900, 1000],
  ]
  up.forEach(([id, buyPrice, buyQty]) => {
    const g = S.ings.find((x) => x.id === id)
    if (!g?.hist) return
    pushHist(g.hist, { from: rd, buyPrice, buyQty })
    syncIng(g)
  })
  S.receipts = [
    {
      id: 'sr1',
      date: rd,
      store: '예시마트',
      total: 22500,
      count: 3,
      fields: 12,
      edited: 1,
      source: 'server',
      savedAt: rd,
      items: [
        { name: '대파', qty: 1, unit: 'kg', amount: 3600 },
        { name: '양파', qty: 3, unit: 'kg', amount: 5000 },
        { name: '돼지고기 앞다리', qty: 1, unit: 'kg', amount: 13900 },
      ],
    },
  ]
  S.ocrGuideSeen = true
  return S
}
