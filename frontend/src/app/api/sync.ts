/**
 * 기기 저장소(state/store.ts)와 서버 동기화.
 *
 * 화면은 항상 기기 저장소를 읽고 고친다. 로그인해서 서버 가게가 연결되면 GET /state 로 통째로 내려받고,
 * 이후 바뀐 내용은 모아서 리소스별 API 로 올린다.
 */
import { toast } from '@/shared/toast'
import { readJson, removeItem, writeJson, writeText } from '../lib/storage'
import { store } from '../state/store'
import type { AppState } from '../types'
import type { StateDto } from '../types/api'
import { collectChanges, toSyncBase, type SyncBase } from './changes'
import { api, ApiRequestError, hasServer, STORE_ID_KEY, getStoreId } from './client'
import { clearIdMap, emptyIdMap, loadIdMap, saveIdMap, type Kind } from './serverId'
import { toAppState, toImportRequest } from './storeMapper'

const BASE_KEY = 'domain.syncBase'
const FLUSH_DELAY_MS = 700
const RETRY_DELAY_MS = 15_000
const ERROR_TOAST_INTERVAL_MS = 30_000

let idMap = loadIdMap()
let base = readJson<SyncBase>(BASE_KEY)
let isFlushing = false
let flushAgain = false
let flushTimer: ReturnType<typeof setTimeout> | undefined
let lastErrorToastAt = 0

export const isSynced = () => hasServer && !!getStoreId() && !!store.get().user && !!base

export const serverId = (kind: Kind, id: string): number | undefined => idMap[kind][id]

export const localId = (kind: Kind, id: number): string | undefined =>
  Object.keys(idMap[kind]).find((key) => idMap[kind][key] === id)

function setBase(next: SyncBase | null) {
  base = next
  if (next) writeJson(BASE_KEY, next)
  else removeItem(BASE_KEY)
}

function scheduleFlush(delay: number) {
  clearTimeout(flushTimer)
  flushTimer = setTimeout(() => void flush(), delay)
}

/** 서버 데이터로 기기 저장소를 바꾼다. 아직 올리지 않은 변경은 먼저 올린다. */
export async function pull() {
  if (!hasServer || !getStoreId()) return
  if (base) await flush()
  const next = toAppState(await api<StateDto>('/state'), store.get())
  idMap = next.idMap
  saveIdMap(idMap)
  store.replace(next.state)
  setBase(toSyncBase(store.get()))
}

/** 기기 데이터로 서버에 새 가게를 만든다. */
export async function importLocal() {
  if (!hasServer || !store.get().user) return
  const { store_id } = await api<{ store_id: number }>('/import', {
    method: 'POST',
    body: toImportRequest(store.get()),
  })
  writeText(STORE_ID_KEY, String(store_id))
  await pull()
}

/**
 * 로그인 직후 서버 가게를 연결한다.
 * - pulled: 서버 가게를 내려받음
 * - imported: 서버에 가게가 없어 기기 데이터를 옮김
 * - none: 양쪽 모두 가게가 없음 (온보딩에서 생성)
 * - off: 서버를 쓸 수 없음
 */
export async function connect(): Promise<'pulled' | 'imported' | 'none' | 'off'> {
  if (!hasServer) return 'off'
  try {
    const stores = await serverStores()
    if (stores.length) {
      if (!stores.some((s) => String(s.id) === getStoreId())) {
        base = null
        writeText(STORE_ID_KEY, String(stores[0].id))
      }
      await pull()
      return 'pulled'
    }
    removeItem(STORE_ID_KEY)
    base = null
    if (!store.get().onboarded) return 'none'
    await importLocal()
    return 'imported'
  } catch (error) {
    toast(
      error instanceof ApiRequestError && error.status
        ? error.message
        : '서버에 연결하지 못했어요. 기록은 이 기기에 먼저 저장할게요.',
    )
    return 'off'
  }
}

/** 앱을 다시 열었을 때 서버의 최신 데이터를 받는다. */
export async function resume() {
  if (!hasServer || !store.get().user) return
  try {
    if (getStoreId() && base) await pull()
    else await connect()
  } catch (error) {
    console.warn('서버 데이터를 받지 못해 기기 데이터를 사용합니다.', error)
  }
}

export function disconnect() {
  clearTimeout(flushTimer)
  resetConnection()
}

function resetConnection() {
  idMap = emptyIdMap()
  clearIdMap()
  setBase(null)
  removeItem(STORE_ID_KEY)
}

/** 바뀐 내용을 서버에 올린다. 실패하면 잠시 뒤 다시 시도한다. */
export async function flush(): Promise<void> {
  if (!isSynced() || !base) return
  if (isFlushing) {
    flushAgain = true
    return
  }
  isFlushing = true
  try {
    for (const change of collectChanges(store.get(), base, idMap)) {
      try {
        await change.send()
      } catch (error) {
        // 입력값 오류는 다시 보내도 실패하므로 해당 항목만 건너뛴다
        const isInvalidInput = error instanceof ApiRequestError && [400, 422].includes(error.status)
        if (!isInvalidInput) throw error
        toast(error.message)
      }
      change.commit(base)
      saveIdMap(idMap)
      writeJson(BASE_KEY, base)
    }
  } catch (error) {
    notifyFlushError(error)
    scheduleFlush(RETRY_DELAY_MS)
  } finally {
    isFlushing = false
    if (flushAgain) {
      flushAgain = false
      void flush()
    }
  }
}

function notifyFlushError(error: unknown) {
  if (Date.now() - lastErrorToastAt <= ERROR_TOAST_INTERVAL_MS) return
  lastErrorToastAt = Date.now()
  toast(
    error instanceof ApiRequestError && error.status
      ? `서버 저장 실패: ${error.message}`
      : '서버에 저장하지 못했어요. 이 기기에 저장해 두고 다시 시도할게요.',
  )
}

store.subscribe(() => {
  if (isSynced()) scheduleFlush(FLUSH_DELAY_MS)
})

export async function serverStores() {
  const { items } = await api<{ items: { id: number; name: string; biz_type: string }[] }>('/stores')
  return items
}

export async function switchServerStore(id: string) {
  if (base) await flush()
  setBase(null)
  writeText(STORE_ID_KEY, id)
  await pull()
}

export async function newServerStore(next: AppState) {
  if (base) await flush()
  resetConnection()
  store.replace(next)
  await importLocal()
}
