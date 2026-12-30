import { createContext, useContext } from 'react'
import type { DocKey } from '../data/docs'
import type { User } from '../types'

/** 화면 위에 띄우는 시트 */
export type Layer =
  | { kind: 'sales' }
  | { kind: 'day'; date: string }
  | { kind: 'alerts' }
  | { kind: 'transactions'; year: number; month: number }
  | { kind: 'menu'; id?: string }
  | { kind: 'ingredient'; id?: string }
  | { kind: 'fixedCost'; id?: string }
  | { kind: 'receiptGuide' }
  | { kind: 'receipt' }
  | { kind: 'receiptDetail'; id: string }
  | { kind: 'loginPrompt' }
  | { kind: 'doc'; doc: DocKey }

export interface AuthScreen {
  mode: 'main' | 'email'
  tab: 'signup' | 'login'
  /** 로그인 뒤 돌아갈 주소 */
  from: string
}

export interface UiContextValue {
  /** 판매 입력과 장부에서 선택한 날짜 */
  selectedDate: string
  setSelectedDate: (date: string) => void
  /** 판매 입력에서 선택한 채널 */
  channelId: string
  setChannelId: (id: string) => void
  layer: Layer | null
  open: (layer: Layer) => void
  close: () => void
  openTodaySales: () => void
  /** 처음이면 사용법부터 보여 준다. */
  openReceipt: () => void
  /** 첫 기록을 저장한 비회원에게 로그인을 권한다. 한 번 미루면 다시 띄우지 않는다. */
  suggestLogin: () => void
  skipLogin: () => void
  go: (path: string) => void
  auth: AuthScreen
  setAuth: (changes: Partial<AuthScreen>) => void
  openAuth: (changes?: Partial<AuthScreen>) => void
  signedIn: (user: User) => Promise<void>
}

export const UiContext = createContext<UiContextValue | null>(null)

export function useUi() {
  const value = useContext(UiContext)
  if (!value) throw new Error('useUi 는 UiProvider 안에서만 사용할 수 있습니다.')
  return value
}

/** 로그인 뒤 돌아갈 주소. 로그인·온보딩 화면이면 홈으로 보낸다. */
export const returnPath = (from: string) => (!from || ['/auth', '/onboarding'].includes(from) ? '/' : from)
