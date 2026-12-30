/**
 * 앱 데이터 저장소. 기기(localStorage)에 저장하고, 서버 동기화는 api/sync.ts 가 이 저장소를 구독해 처리한다.
 *
 *   const state = useStore()
 *   store.update((draft) => { draft.settings.store = '새 이름' })
 */
import { useSyncExternalStore } from 'react'
import { createEmitter } from '@/shared/emitter'
import { createEmptyStore, boot } from '../lib/seed'
import { readJson, writeJson } from '../lib/storage'
import type { AppState } from '../types'
import { migrate } from './migrate'

const STORAGE_KEY = 'todaymargin.v1'

const { emit, subscribe } = createEmitter()
let state = migrate(readJson<AppState>(STORAGE_KEY) ?? createEmptyStore())
boot(state)
writeJson(STORAGE_KEY, state)

function setState(next: AppState) {
  state = next
  writeJson(STORAGE_KEY, state)
  emit()
}

export const store = {
  get: () => state,
  /** 복사본을 고친 뒤 교체한다. */
  update(recipe: (draft: AppState) => void) {
    const draft = structuredClone(state)
    recipe(draft)
    setState(draft)
  },
  /** 가게 전환, 서버 내려받기, 로그아웃처럼 전체를 바꿀 때 쓴다. */
  replace(next: AppState) {
    boot(next)
    setState(next)
  },
  /** 날짜가 바뀌면 오늘 기준 값을 다시 계산하도록 화면을 갱신한다. */
  refresh() {
    store.update(boot)
  },
  subscribe,
}

export const useStore = () => useSyncExternalStore(store.subscribe, store.get)
