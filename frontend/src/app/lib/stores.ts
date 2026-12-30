/**
 * 여러 가게 관리.
 * 서버에 연결된 계정은 서버의 가게 목록을 쓴다. 체험 모드에서는 보고 있는 가게를 기본 저장소에 두고,
 * 나머지는 가게별 저장소(todaymargin.v1@<key>)에 보관한다.
 */
import { getStoreId } from '../api/client'
import { newServerStore, serverStores, switchServerStore, isSynced } from '../api/sync'
import { store } from '../state/store'
import type { AppState, BizKey } from '../types'
import { createId } from './format'
import { createFromTemplate } from './seed'
import { resetMenuChecked } from './starter'
import { readJson, removeItem, writeJson } from './storage'

export interface StoreEntry {
  key: string
  name: string
  tpl: BizKey
  /** 서버 가게 id. 체험 모드에서는 없다. */
  server?: string
  cur: boolean
}

type LocalStore = Pick<StoreEntry, 'key' | 'name' | 'tpl'>

const LIST_KEY = 'domain.stores'
const CURRENT_KEY = 'domain.curStore'
const archiveKey = (key: string) => `todaymargin.v1@${key}`

/** 기기에 저장된 가게 목록. 보고 있는 가게의 이름과 업종은 최신 값으로 맞춘다. */
function loadLocalStores() {
  const { settings, tpl } = store.get()
  const stores = readJson<LocalStore[]>(LIST_KEY) ?? []
  const currentKey = readJson<string>(CURRENT_KEY)
  let current = stores.find((entry) => entry.key === currentKey)
  if (!current) {
    current = { key: `l${createId()}`, name: '', tpl }
    stores.unshift(current)
    writeJson(CURRENT_KEY, current.key)
  }
  current.name = settings.store || '내 가게'
  current.tpl = tpl
  writeJson(LIST_KEY, stores)
  return { stores, currentKey: current.key }
}

export async function listStores(): Promise<StoreEntry[]> {
  if (!isSynced()) {
    const { stores, currentKey } = loadLocalStores()
    return stores.map((entry) => ({ ...entry, cur: entry.key === currentKey }))
  }
  const currentId = getStoreId()
  return (await serverStores()).map((row) => {
    const id = String(row.id)
    const isCurrent = id === currentId
    return {
      key: `s${id}`,
      name: (isCurrent && store.get().settings.store) || row.name,
      tpl: row.biz_type as BizKey,
      server: id,
      cur: isCurrent,
    }
  })
}

export async function switchStore(entry: StoreEntry) {
  if (entry.cur) return
  if (entry.server) return switchServerStore(entry.server)

  const { currentKey } = loadLocalStores()
  writeJson(archiveKey(currentKey), store.get())
  const next = readJson<AppState>(archiveKey(entry.key))
  if (!next) return
  removeItem(archiveKey(entry.key))
  writeJson(CURRENT_KEY, entry.key)
  store.replace({ ...next, user: store.get().user ?? null })
}

export async function addStore(name: string, tpl: BizKey) {
  resetMenuChecked()
  const current = store.get()
  const template = createFromTemplate(tpl)
  const next: AppState = {
    ...template,
    settings: { ...template.settings, store: name.trim() || '새 가게', close: current.settings.close },
    user: current.user ?? null,
    onboarded: true,
    ocrGuideSeen: current.ocrGuideSeen,
  }
  if (isSynced()) return newServerStore(next)

  const { stores, currentKey } = loadLocalStores()
  const key = `l${createId()}`
  writeJson(archiveKey(currentKey), current)
  writeJson(LIST_KEY, [...stores, { key, name: next.settings.store, tpl }])
  writeJson(CURRENT_KEY, key)
  store.replace(next)
}

/** 로그아웃·탈퇴할 때 보관한 가게까지 지운다. */
export function clearStores() {
  const stores = readJson<LocalStore[]>(LIST_KEY) ?? []
  stores.forEach((entry) => removeItem(archiveKey(entry.key)))
  removeItem(LIST_KEY)
  removeItem(CURRENT_KEY)
}
