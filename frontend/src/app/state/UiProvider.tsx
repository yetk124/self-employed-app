import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { track } from '@/shared/analytics'
import { toast } from '@/shared/toast'
import { connect, resume } from '../api/sync'
import { authApi, PROVIDER_LABELS } from '../auth/auth'
import { todayKey } from '../lib/date'
import { readText, writeText } from '../lib/storage'
import type { User } from '../types'
import { store } from './store'
import { returnPath, UiContext, type AuthScreen, type Layer, type UiContextValue } from './ui'

const LOGIN_SKIPPED_KEY = 'domain.gateSkip'
const session = () => sessionStorage

export default function UiProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [selectedDate, setSelectedDate] = useState(todayKey)
  const [channelId, setChannelId] = useState('hall')
  const [layer, setLayer] = useState<Layer | null>(null)
  const [auth, setAuthState] = useState<AuthScreen>({ mode: 'main', tab: 'signup', from: '/' })
  const isLoginSkipped = useRef(readText(LOGIN_SKIPPED_KEY, session) === '1')

  const close = useCallback(() => setLayer(null), [])

  const go = useCallback(
    (path: string) => {
      setLayer(null)
      navigate(path)
      scrollTo(0, 0)
    },
    [navigate],
  )

  const openTodaySales = useCallback(() => {
    setSelectedDate(todayKey())
    setLayer({ kind: 'sales' })
  }, [])

  const openReceipt = useCallback(() => setLayer({ kind: store.get().ocrGuideSeen ? 'receipt' : 'receiptGuide' }), [])

  const suggestLogin = useCallback(() => {
    setLayer(store.get().user || isLoginSkipped.current ? null : { kind: 'loginPrompt' })
  }, [])

  const skipLogin = useCallback(() => {
    isLoginSkipped.current = true
    writeText(LOGIN_SKIPPED_KEY, '1', session)
    setLayer(null)
  }, [])

  const setAuth = useCallback(
    (changes: Partial<AuthScreen>) => setAuthState((current) => ({ ...current, ...changes })),
    [],
  )

  const openAuth = useCallback(
    (changes: Partial<AuthScreen> = {}) => {
      setAuth({ mode: 'main', ...(pathname !== '/auth' && { from: pathname }), ...changes })
      go('/auth')
    },
    [pathname, setAuth, go],
  )

  const signedIn = useCallback(
    async (user: User) => {
      store.update((draft) => {
        draft.user = { ...user, since: draft.user?.since || new Date().toISOString() }
      })
      track('login', { method: user.provider })

      const isImported = (await connect()) === 'imported'
      if (isImported) toast('이 기기에 입력한 기록을 계정에 옮겼어요.')
      if (!store.get().onboarded) {
        navigate('/onboarding')
        scrollTo(0, 0)
        return
      }
      navigate(returnPath(auth.from))
      if (!isImported) toast(`${PROVIDER_LABELS[user.provider]} 계정으로 로그인했어요.`)
    },
    [auth.from, navigate],
  )

  useEffect(() => {
    void resume()
  }, [])

  // 카카오·구글 로그인 화면에서 돌아온 경우
  useEffect(() => {
    const subscription = authApi.onSession((user) => {
      if (!store.get().user) void signedIn(user)
    })
    return () => {
      void subscription.then((unsubscribe) => unsubscribe())
    }
  }, [signedIn])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    addEventListener('keydown', handleKeyDown)
    return () => removeEventListener('keydown', handleKeyDown)
  }, [close])

  const value = useMemo<UiContextValue>(
    () => ({
      selectedDate,
      setSelectedDate,
      channelId,
      setChannelId,
      layer,
      open: setLayer,
      close,
      openTodaySales,
      openReceipt,
      suggestLogin,
      skipLogin,
      go,
      auth,
      setAuth,
      openAuth,
      signedIn,
    }),
    [
      selectedDate,
      channelId,
      layer,
      close,
      openTodaySales,
      openReceipt,
      suggestLogin,
      skipLogin,
      go,
      auth,
      setAuth,
      openAuth,
      signedIn,
    ],
  )
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>
}
