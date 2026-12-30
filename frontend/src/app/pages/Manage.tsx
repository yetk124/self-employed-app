import type { ComponentType } from 'react'
import { useSearchParams } from 'react-router'
import { track } from '@/shared/analytics'
import Icon from '../components/Icon'
import PageHeader from '../components/PageHeader'
import { useUi } from '../state/ui'
import FixedCostTab from './manage/FixedCostTab'
import IngredientTab from './manage/IngredientTab'
import MenuTab from './manage/MenuTab'

interface Tab {
  /** 주소의 ?tab= 값 */
  key: string
  label: string
  layer: 'menu' | 'ingredient' | 'fixedCost'
  Content: ComponentType
}

const TABS: Tab[] = [
  { key: 'menu', label: '메뉴', layer: 'menu', Content: MenuTab },
  { key: 'ing', label: '식자재', layer: 'ingredient', Content: IngredientTab },
  { key: 'fix', label: '고정비', layer: 'fixedCost', Content: FixedCostTab },
]

export default function Manage() {
  const { open } = useUi()
  const [params, setParams] = useSearchParams()
  const current = TABS.find((tab) => tab.key === params.get('tab')) ?? TABS[0]

  const selectTab = ({ key }: Tab) => {
    track('margin_tab', { tab: key })
    setParams(key === TABS[0].key ? {} : { tab: key }, { replace: true })
  }

  return (
    <>
      <PageHeader
        title="관리"
        right={
          <button className="rd-pillbtn" onClick={() => open({ kind: current.layer })}>
            <Icon name="plus" />
            {current.label} 추가
          </button>
        }
      />
      <div className="rd-utabs" role="tablist" aria-label="관리 항목 전환">
        {TABS.map((tab) => (
          <button key={tab.key} role="tab" aria-selected={tab === current} onClick={() => selectTab(tab)}>
            {tab.label}
          </button>
        ))}
      </div>
      <div className="rd-stack" style={{ marginTop: 0 }}>
        <current.Content />
      </div>
    </>
  )
}
