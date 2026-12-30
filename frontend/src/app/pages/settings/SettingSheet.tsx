import { averageDailyRevenue } from '../../lib/calc'
import { formatNumber, formatWon } from '../../lib/format'
import { DEFAULT_COST_WARN, prefs, usePrefs } from '../../lib/prefs'
import { useStore } from '../../state/store'
import AddStoreSheet from './AddStoreSheet'
import ChannelsSheet from './ChannelsSheet'
import HoursSheet from './HoursSheet'
import NumberSheet from './NumberSheet'
import OffDaysSheet from './OffDaysSheet'
import SampleSheet from './SampleSheet'
import TemplateSheet from './TemplateSheet'
import { updateSettings } from './updateSettings'

export type SettingSheetKind =
  'hours' | 'offDays' | 'goal' | 'costWarn' | 'channels' | 'tables' | 'template' | 'sample' | 'addStore'

const COST_WARN_RANGE = { min: 10, max: 90 }

export default function SettingSheet({ kind, onClose }: { kind: SettingSheetKind; onClose: () => void }) {
  switch (kind) {
    case 'hours':
      return <HoursSheet onClose={onClose} />
    case 'offDays':
      return <OffDaysSheet onClose={onClose} />
    case 'goal':
      return <GoalSheet onClose={onClose} />
    case 'costWarn':
      return <CostWarnSheet onClose={onClose} />
    case 'channels':
      return <ChannelsSheet onClose={onClose} />
    case 'tables':
      return <TablesSheet onClose={onClose} />
    case 'template':
      return <TemplateSheet onClose={onClose} />
    case 'sample':
      return <SampleSheet onClose={onClose} />
    case 'addStore':
      return <AddStoreSheet onClose={onClose} />
  }
}

function GoalSheet({ onClose }: { onClose: () => void }) {
  const state = useStore()
  const average = averageDailyRevenue(state)
  return (
    <NumberSheet
      title="하루 목표 매출"
      unit="원"
      initialValue={Number(state.settings.goal ?? 0)}
      placeholder={formatNumber(average)}
      description={`장부의 목표 달성 표시와 홈 진행 막대가 이 금액 기준이에요. 비우면 최근 4주 평균(${formatWon(average)})으로 정해요.`}
      onSave={(goal) => updateSettings({ goal: goal ? String(goal) : '' })}
      onClose={onClose}
    />
  )
}

function CostWarnSheet({ onClose }: { onClose: () => void }) {
  const { costWarn } = usePrefs()
  const save = (value: number) => {
    const { min, max } = COST_WARN_RANGE
    prefs.set({ costWarn: Math.min(max, Math.max(min, value || DEFAULT_COST_WARN)) })
  }
  return (
    <NumberSheet
      title="원가율 경고 기준"
      unit="%"
      initialValue={costWarn}
      placeholder={String(DEFAULT_COST_WARN)}
      description="메뉴 원가율이 이 값을 넘으면 관리 화면과 알림에서 알려 드려요. 보통 30~40%를 써요."
      onSave={save}
      onClose={onClose}
    />
  )
}

function TablesSheet({ onClose }: { onClose: () => void }) {
  const { tables } = useStore().settings
  return (
    <NumberSheet
      title="테이블 수"
      unit="개"
      initialValue={Number(tables ?? 0)}
      placeholder="0"
      description="테이블 회전율과 테이블당 고정비 계산에 써요."
      onSave={(count) => updateSettings({ tables: count || '' })}
      onClose={onClose}
    />
  )
}
