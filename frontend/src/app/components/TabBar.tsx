import { useLocation } from 'react-router'
import { useUi } from '../state/ui'
import Icon, { type IconName } from './Icon'

interface Tab {
  path: string
  label: string
  icon: IconName
  activeIcon: IconName
}

const LEFT_TABS: Tab[] = [
  { path: '/', label: '홈', icon: 'home', activeIcon: 'homeFilled' },
  { path: '/ledger', label: '장부', icon: 'book', activeIcon: 'bookFilled' },
]
const RIGHT_TABS: Tab[] = [
  { path: '/manage', label: '관리', icon: 'manage', activeIcon: 'manageFilled' },
  { path: '/settings', label: '설정', icon: 'gear', activeIcon: 'gearFilled' },
]

const vibrate = () => navigator.vibrate?.(8)

export default function TabBar() {
  const { openTodaySales } = useUi()
  const { pathname } = useLocation()
  if (pathname === '/auth' || pathname === '/onboarding') return null

  // 지표는 홈에서 들어가는 화면이라 홈 탭을 활성으로 둔다
  const activePath = pathname === '/metrics' ? '/' : pathname
  const renderTab = (tab: Tab) => <TabButton key={tab.path} tab={tab} isActive={tab.path === activePath} />
  return (
    <nav className="nav" aria-label="메뉴">
      <div className="nav-in">
        {LEFT_TABS.map(renderTab)}
        <button className="tab-add" onPointerDown={vibrate} onClick={openTodaySales}>
          <i>
            <Icon name="plus" />
          </i>
          판매 입력
        </button>
        {RIGHT_TABS.map(renderTab)}
      </div>
    </nav>
  )
}

function TabButton({ tab, isActive }: { tab: Tab; isActive: boolean }) {
  const { go } = useUi()
  return (
    <button
      className="tab"
      aria-current={isActive ? 'page' : undefined}
      onPointerDown={vibrate}
      onClick={() => go(tab.path)}
    >
      <span className="ti">
        <Icon name={isActive ? tab.activeIcon : tab.icon} />
      </span>
      <span>{tab.label}</span>
    </button>
  )
}
