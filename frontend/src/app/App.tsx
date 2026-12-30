import { useEffect, type CSSProperties } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import Toaster from '@/shared/Toaster'
import LayerSheet from './LayerSheet'
import TabBar from './components/TabBar'
import { classNames } from './lib/classNames'
import { todayKey } from './lib/date'
import { remindClosing } from './lib/pwa'
import AuthPage from './pages/AuthPage'
import Home from './pages/Home'
import Ledger from './pages/Ledger'
import Manage from './pages/Manage'
import Metrics from './pages/Metrics'
import Onboarding from './pages/Onboarding'
import Settings from './pages/Settings'
import { store, useStore } from './state/store'

const CHECK_INTERVAL_MS = 30_000
const HOME_THEME = { light: '#ec5a5f', dark: '#b8434a' }
const DEFAULT_THEME = { light: '#ffffff', dark: '#1a1817' }

/** 탭 순서. 화면 전환 애니메이션의 방향을 정한다. */
const PAGE_ORDER: Record<string, number> = {
  '/': 0,
  '/metrics': 0.5,
  '/ledger': 1,
  '/manage': 2,
  '/settings': 3,
  '/auth': 4,
  '/onboarding': 5,
}

let lastPath = ''

export default function App() {
  const { pathname, search } = useLocation()
  const { onboarded, user } = useStore()
  const isForward = (PAGE_ORDER[pathname] ?? 0) >= (PAGE_ORDER[lastPath] ?? 0)
  const isPageChanged = lastPath !== '' && lastPath !== pathname
  useEffect(() => {
    lastPath = pathname
  }, [pathname])

  useThemeColor(pathname)
  useHashScroll()
  usePeriodicCheck()

  const isAuth = pathname === '/auth'
  const isOnboarding = pathname === '/onboarding'
  if (!onboarded && !isAuth && !isOnboarding) return <Navigate to={user ? '/onboarding' : '/auth'} replace />

  const className = classNames(
    'app',
    isPageChanged && 'enter',
    isAuth && 'authbg',
    !isAuth && !isOnboarding && 'homebg',
    pathname === '/manage' && 'mgmt',
    pathname === '/settings' && 'setpg',
  )
  return (
    <>
      <div className={className} key={pathname} style={{ '--dx': isForward ? '14px' : '-14px' } as CSSProperties}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/metrics" element={<Metrics />} />
          {/* ?d= 로 다른 날짜를 열면 그 달부터 다시 보여 준다 */}
          <Route path="/ledger" element={<Ledger key={search} />} />
          <Route path="/manage" element={<Manage />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <TabBar />
      <div id="layer">
        <LayerSheet />
      </div>
      <Toaster />
    </>
  )
}

/** 홈은 머리글이 대표 색이라 휴대폰 상태 표시줄 색도 맞춘다. */
function useThemeColor(pathname: string) {
  useEffect(() => {
    const isHome = pathname === '/'
    const theme = isHome ? HOME_THEME : DEFAULT_THEME
    document.body.classList.toggle('on-home', isHome)
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
      meta.content = meta.media.includes('dark') ? theme.dark : theme.light
    })
  }, [pathname])
}

/** 주소의 #id 위치로 스크롤한다. 예: /metrics#mx-bep */
function useHashScroll() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    const timer = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }), 60)
    return () => clearTimeout(timer)
  }, [pathname, hash])
}

/** 앱을 켜 둔 동안 날짜 변경과 마감 알림을 확인한다. */
function usePeriodicCheck() {
  useEffect(() => {
    let currentDate = todayKey()
    const check = async () => {
      if (todayKey() !== currentDate) {
        currentDate = todayKey()
        store.refresh()
      }
      if (!(await remindClosing(store.get()))) return
      store.update((draft) => {
        draft.settings.lastNotified = todayKey()
      })
    }
    void check()
    const timer = setInterval(check, CHECK_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])
}
