import { useLocation } from 'react-router'
import { useUi } from '../state/ui'
import Icon, { type IconName } from './Icon'

const TABS: [path: string, label: string, icon: IconName, on: IconName][] = [
  ['/', '홈', 'home', 'homeF'],
  ['/ledger', '장부', 'book', 'bookF'],
  ['/manage', '관리', 'manage', 'manageF'],
  ['/settings', '설정', 'gear', 'gearF'],
]

const buzz = (ms = 8) => {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* 무시 */
  }
}

/** 하단 탭. 가운데 + 는 어느 화면에서든 오늘 판매 입력을 열어요. */
export default function TabBar() {
  const { go, salesToday } = useUi()
  const { pathname } = useLocation()
  if (pathname === '/auth' || pathname === '/onboarding') return null
  const cur = pathname === '/metrics' ? '/' : pathname
  const tab = ([path, label, icon, on]: (typeof TABS)[number]) => (
    <button
      key={path}
      className="tab"
      aria-current={path === cur ? 'page' : undefined}
      onPointerDown={() => buzz(8)}
      onClick={() => go(path)}
    >
      <span className="ti">
        <Icon name={path === cur ? on : icon} />
      </span>
      <span>{label}</span>
    </button>
  )
  return (
    <nav className="nav" aria-label="메뉴">
      <div className="nav-in">
        {TABS.slice(0, 2).map(tab)}
        <button className="tab-add" onPointerDown={() => buzz(8)} onClick={salesToday}>
          <i>
            <Icon name="plus" />
          </i>
          판매 입력
        </button>
        {TABS.slice(2).map(tab)}
      </div>
    </nav>
  )
}
