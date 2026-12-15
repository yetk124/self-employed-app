import { useSearchParams } from 'react-router'
import { track } from '@/shared/analytics'
import { toast } from '@/shared/toast'
import { RdAddBtn, RdTop } from '../components/rd'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'
import FixedTab from './manage/FixedTab'
import IngTab from './manage/IngTab'
import MenuTab from './manage/MenuTab'

type Tab = 'menu' | 'ing' | 'fix'
const TABS: [Tab, string][] = [
  ['menu', '메뉴'],
  ['ing', '식자재'],
  ['fix', '고정비'],
]
const ADD: Record<Tab, string> = { menu: '메뉴 추가', ing: '식자재 추가', fix: '고정비 추가' }

/** 관리 (시안 관리 E · 식자재 D · 고정비 D): 밑줄 탭 + 탭별 화면 */
export default function Manage() {
  const S = useStore()
  const { gate } = useUi()
  const [params, setParams] = useSearchParams()
  const q = params.get('tab') as Tab | null
  const tab: Tab = q && ['menu', 'ing', 'fix'].includes(q) ? q : 'menu'
  const add = () => {
    if (tab === 'menu') {
      if (!S.ings.length) return toast('식자재를 먼저 등록하세요.')
      gate({ kind: 'menu' })
    } else if (tab === 'ing') gate({ kind: 'ing' })
    else gate({ kind: 'fixed' })
  }
  return (
    <>
      <RdTop title="관리" right={<RdAddBtn label={ADD[tab]} onClick={add} />} />
      <div className="rd-utabs" role="tablist" aria-label="관리 항목 전환">
        {TABS.map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => {
              track('margin_tab', { tab: k })
              setParams(k === 'menu' ? {} : { tab: k }, { replace: true })
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="rd-stack" style={{ marginTop: 16 }}>
        {tab === 'ing' ? <IngTab /> : tab === 'fix' ? <FixedTab /> : <MenuTab />}
      </div>
    </>
  )
}
