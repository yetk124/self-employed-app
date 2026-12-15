/**
 * 여러 가게 (한 사장님이 가게를 여러 개 운영할 때).
 * - 서버와 연결된 계정: 가게 목록은 서버(GET /api/stores), 바꾸면 그 가게를 통째로 내려받아요.
 * - 기기에만 저장하는 경우: 가게마다 기기 저장소 칸을 따로 둬요 (todaymargin.v1@<key>).
 *   지금 보는 가게는 늘 기본 칸(todaymargin.v1)에 있어요.
 */
import { newServerStore, serverStores, switchServerStore, syncOn, currentServerStore } from '../api/sync'
import { store } from '../state/store'
import type { AppState, BizKey } from '../types'
import { uid } from './format'
import { seed } from './seed'

export interface StoreEntry {
  key: string
  name: string
  tpl: BizKey
  /** 서버 가게 id (서버 연결일 때) */
  server?: string
  cur: boolean
}

const REG = 'domain.stores',
  CUR = 'domain.curStore',
  SLOT = (k: string) => 'todaymargin.v1@' + k

const read = <T>(k: string): T | null => {
  try {
    const s = localStorage.getItem(k)
    return s ? (JSON.parse(s) as T) : null
  } catch {
    return null
  }
}
const write = (k: string, v: unknown) => {
  try {
    if (v === null) localStorage.removeItem(k)
    else localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* 저장 공간이 없거나 막힌 경우 */
  }
}

type Reg = { key: string; name: string; tpl: BizKey }[]

/** 기기 목록을 지금 가게 이름·업종으로 맞춰서 돌려줘요 */
function localReg(): { reg: Reg; cur: string } {
  const S = store.get()
  const reg = read<Reg>(REG) ?? []
  let cur = read<string>(CUR) ?? ''
  if (!cur || !reg.some((r) => r.key === cur)) {
    cur = 'l' + uid()
    reg.unshift({ key: cur, name: S.settings.store, tpl: S.tpl })
    write(CUR, cur)
  }
  const me = reg.find((r) => r.key === cur)!
  me.name = S.settings.store || '내 가게'
  me.tpl = S.tpl
  write(REG, reg)
  return { reg, cur }
}

export async function listStores(): Promise<StoreEntry[]> {
  if (syncOn()) {
    const sid = currentServerStore()
    return (await serverStores()).map((x) => ({
      key: 's' + x.id,
      name: String(x.id) === sid ? store.get().settings.store || x.name : x.name,
      tpl: x.biz_type as BizKey,
      server: String(x.id),
      cur: String(x.id) === sid,
    }))
  }
  const { reg, cur } = localReg()
  return reg.map((r) => ({ ...r, cur: r.key === cur }))
}

/** 다른 가게로 바꾸기 */
export async function switchStore(e: StoreEntry) {
  if (e.cur) return
  if (e.server) return switchServerStore(e.server)
  const { cur } = localReg()
  write(SLOT(cur), store.get())
  const next = read<AppState>(SLOT(e.key))
  if (!next) return
  next.user = store.get().user ?? null
  write(SLOT(e.key), null)
  write(CUR, e.key)
  store.replace(next)
}

/** 새 가게 만들기 (업종 템플릿으로 시작) */
export async function addStore(name: string, tpl: BizKey) {
  const S = store.get()
  const next = seed(tpl)
  next.settings.store = name.trim() || '새 가게'
  next.settings.close = S.settings.close
  next.user = S.user ?? null
  next.onboarded = true
  next.ocrGuideSeen = S.ocrGuideSeen
  if (syncOn()) return newServerStore(next)
  const { reg, cur } = localReg()
  write(SLOT(cur), S)
  const key = 'l' + uid()
  reg.push({ key, name: next.settings.store, tpl })
  write(REG, reg)
  write(CUR, key)
  store.replace(next)
}

/** 로그아웃·탈퇴: 기기에 따로 둔 가게 칸도 지워요 */
export function clearStores() {
  const reg = read<Reg>(REG) ?? []
  reg.forEach((r) => write(SLOT(r.key), null))
  write(REG, null)
  write(CUR, null)
}
