import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppState } from '../types'
import type { StateDto } from '../types/api'

const SERVER_STATE: StateDto = {
  store_id: 1,
  settings: {
    store_id: 1,
    name: '서버 가게',
    biz_type: 'cafe',
    biz_sub: '베이커리',
    open_time: '09:00',
    close_time: '20:00',
    daily_goal: 300000,
    tables: null,
    off_weekdays: [0],
    notify: true,
  },
  channels: [
    { id: 11, name: '홀', fee_rate: 0, fixed_fee: 0 },
    { id: 12, name: '포장', fee_rate: 0, fixed_fee: 300 },
    { id: 13, name: '홀', fee_rate: 5, fixed_fee: 0 },
  ],
  ingredients: [
    {
      id: 21,
      name: '원두',
      unit: 'g',
      buy_price: 28000,
      buy_qty: 1000,
      image_url: null,
      history: [
        { from: '2000-01-01', buy_price: 20000, buy_qty: 1000 },
        { from: '2026-01-02', buy_price: 28000, buy_qty: 1000 },
      ],
    },
    { id: 22, name: '우유', unit: 'ml', buy_price: 2800, buy_qty: 1000, image_url: '/milk.webp', history: [] },
  ],
  menus: [
    {
      id: 31,
      name: '라떼',
      price: 4500,
      image_url: null,
      recipe: [
        { ingredient_id: 21, qty: 20 },
        { ingredient_id: 22, qty: 200 },
      ],
      history: [],
    },
  ],
  sales: { '2026-01-05': { '31': { '11': 3, '12': 1 } } },
  adjustments: [{ date: '2026-01-05', discount: 1000, refund: 0 }],
  off_days: [{ date: '2026-01-06', status: 'off' }],
  fixed_costs: [{ id: 41, name: '월세', amount: 1500000, paid_on: '2026-01-01' }],
  receipts: [
    {
      id: 51,
      purchased_at: '2026-01-02',
      vendor: '행복마트',
      total: 28000,
      count: 1,
      fields_total: 4,
      fields_edited: 0,
      ocr_source: 'server',
      items: [{ name: '원두', qty: 1000, unit: 'g', amount: 28000 }],
    },
  ],
}

type Request = { method: string; path: string; body: unknown }

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
  }
}

let requests: Request[]
let respond: (request: Request) => { status?: number; body: unknown }

async function setup() {
  const sync = await import('./sync')
  const { store } = await import('../state/store')
  store.update((s) => {
    s.user = { provider: 'email', email: 'owner@example.com', name: '사장' }
  })
  return { sync, store }
}

async function setupConnected() {
  const context = await setup()
  await context.sync.connect()
  requests = []
  return context
}

const edit = (store: { update: (fn: (s: AppState) => void) => void }, fn: (s: AppState) => void) => store.update(fn)

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  vi.stubEnv('VITE_API_BASE', 'http://api.test')
  vi.stubGlobal('localStorage', memoryStorage())
  requests = []
  let nextId = 100
  respond = ({ method, path }) => {
    if (path === '/stores') return { body: { items: [{ id: 1, name: '서버 가게', biz_type: 'cafe' }] } }
    if (path === '/state') return { body: SERVER_STATE }
    return { body: method === 'POST' ? { id: nextId++, store_id: 1 } : { ok: true } }
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const request = {
        method: init.method ?? 'GET',
        path: url.replace('http://api.test/api', ''),
        body: init.body ? (JSON.parse(String(init.body)) as unknown) : undefined,
      }
      requests.push(request)
      const { status = 200, body } = respond(request)
      return new Response(JSON.stringify(body), { status })
    }),
  )
  return () => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  }
})

describe('connect', () => {
  it('서버 가게가 있으면 내려받아 기기 데이터를 바꾼다', async () => {
    const { sync, store } = await setup()

    expect(await sync.connect()).toBe('pulled')
    expect(store.get()).toMatchSnapshot()
    expect(sync.isSynced()).toBe(true)
    expect(sync.serverId('ing', 'g21')).toBe(21)
  })

  it('서버 가게가 없고 기기에서 쓰던 가게가 있으면 서버로 옮긴다', async () => {
    const fallback = respond
    respond = (request) => (request.path === '/stores' ? { body: { items: [] } } : fallback(request))
    const { sync, store } = await setup()
    const { createFromTemplate } = await import('../lib/seed')
    store.replace({
      ...createFromTemplate('hansik'),
      user: store.get().user,
      onboarded: true,
      sales: { '2026-01-05': { kjj: { hall: 2 } }, '2999-01-01': { kjj: { hall: 9 } } },
      adj: { '2026-01-05': { disc: 500, ref: 0 } },
      off: { '2026-01-06': 'off' },
      fixed: [
        { id: 'a', name: '월세', amount: 1000.4, date: '2026-01-01' },
        { id: 'b', name: '', amount: 10, date: '2026-01-01' },
      ],
    })

    expect(await sync.connect()).toBe('imported')
    expect(requests.find((r) => r.path === '/import')?.body).toMatchSnapshot()
  })

  it('서버에 연결할 수 없으면 기기 데이터를 유지한다', async () => {
    respond = () => ({ status: 500, body: {} })
    const { sync, store } = await setup()

    expect(await sync.connect()).toBe('off')
    expect(store.get().menus).toEqual([])
  })
})

describe('flush', () => {
  it('바뀐 내용이 없으면 요청하지 않는다', async () => {
    const { sync } = await setupConnected()
    await sync.flush()
    expect(requests).toEqual([])
  })

  it('바뀐 항목만 추가·수정·판매·삭제 순서로 올린다', async () => {
    const { sync, store } = await setupConnected()
    edit(store, (s) => {
      s.settings = {
        ...s.settings,
        store: '새 이름',
        close: '22:00',
        goal: '',
        tables: '8',
        offDays: [1],
        notify: false,
      }
      s.settings.bizSub = undefined
      s.tpl = 'pub'
      s.channels[0].fee = 3
      s.channels.push({ id: 'new-ch', name: ' ', fee: 120, fixed: 10.6 })
      s.ings[0].name = '예가체프'
      s.ings[0].hist!.push({ from: '2026-02-01', buyPrice: 30000, buyQty: 1000 })
      s.ings.push({
        id: 'new-ing',
        name: '시럽',
        unit: 'ml',
        buyPrice: 9000,
        buyQty: 1000,
        hist: [
          { from: '2000-01-01', buyPrice: 8000, buyQty: 1000 },
          { from: '2026-02-01', buyPrice: 9000, buyQty: 1000 },
        ],
      })
      s.menus[0].name = '카페라떼'
      s.menus[0].hist!.push({ from: '2026-02-01', price: 5000, items: [{ ing: 'g21', qty: 25 }] })
      s.menus.push({ id: 'new-menu', name: '바닐라라떼', price: 5500, items: [{ ing: 'new-ing', qty: 15 }] })
      s.sales['2026-01-07'] = { 'new-menu': { hall: 2, 'new-ch': 1 }, m31: { takeout: 0 } }
      s.adj['2026-01-07'] = { disc: 0, ref: 700 }
      delete s.adj['2026-01-05']
      s.off = { '2026-01-08': 'open' }
      s.fixed[0].amount = 1600000
      s.fixed.push({ id: 'new-fixed', name: '관리비', amount: 90000, date: '2026-01-03' })
    })

    await sync.flush()

    expect(requests).toMatchSnapshot()
    requests = []
    await sync.flush()
    expect(requests).toEqual([])
  })

  it('지운 항목은 메뉴, 식자재, 채널, 고정비 순서로 삭제한다', async () => {
    const { sync, store } = await setupConnected()
    edit(store, (s) => {
      s.fixed = []
      s.channels.splice(2, 1)
      s.ings = s.ings.slice(1)
      s.menus = []
    })

    await sync.flush()

    expect(requests.map((r) => `${r.method} ${r.path}`)).toEqual([
      'DELETE /menus/31',
      'DELETE /ingredients/21',
      'DELETE /channels/13',
      'DELETE /fixed-costs/41',
    ])
  })

  it('판매 기록을 모두 지우면 한 번에 삭제한다', async () => {
    const { sync, store } = await setupConnected()
    edit(store, (s) => {
      s.sales = {}
      s.adj = {}
    })

    await sync.flush()

    expect(requests.map((r) => `${r.method} ${r.path}`)).toEqual(['DELETE /sales'])
  })

  it('입력값 오류는 건너뛰고 서버 오류는 15초 뒤 다시 시도한다', async () => {
    const { sync, store } = await setupConnected()
    const fallback = respond
    respond = (request) => {
      if (request.path === '/settings') return { status: 422, body: { error: { code: 'X', message: '오류' } } }
      if (request.path === '/fixed-costs/41') return { status: 503, body: {} }
      return fallback(request)
    }
    edit(store, (s) => {
      s.settings.store = '새 이름'
      s.fixed[0].amount = 1
    })

    await sync.flush()
    expect(requests.map((r) => r.path)).toEqual(['/settings', '/fixed-costs/41'])

    respond = fallback
    requests = []
    await vi.advanceTimersByTimeAsync(15000)
    expect(requests.map((r) => r.path)).toEqual(['/fixed-costs/41'])
  })

  it('변경을 0.7초 모았다가 올린다', async () => {
    const { store } = await setupConnected()
    edit(store, (s) => void (s.settings.store = '가'))
    await vi.advanceTimersByTimeAsync(600)
    edit(store, (s) => void (s.settings.store = '가나'))
    await vi.advanceTimersByTimeAsync(600)
    expect(requests).toEqual([])
    await vi.advanceTimersByTimeAsync(100)
    expect(requests).toEqual([{ method: 'PUT', path: '/settings', body: { name: '가나' } }])
  })
})
