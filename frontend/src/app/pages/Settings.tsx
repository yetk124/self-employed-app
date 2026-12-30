import { useState } from 'react'
import PageHeader from '../components/PageHeader'
import { averageDailyRevenue } from '../lib/calc'
import { WEEKDAY_ORDER, WEEKDAYS } from '../lib/date'
import { formatWon } from '../lib/format'
import { usePrefs } from '../lib/prefs'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'
import AccountCard from './settings/AccountCard'
import DataSection from './settings/DataSection'
import NotificationSection from './settings/NotificationSection'
import SettingRow from './settings/SettingRow'
import SettingSheet, { type SettingSheetKind } from './settings/SettingSheet'
import StoreSwitcher from './settings/StoreSwitcher'

function describeOffDays(offDays: number[]) {
  if (!offDays.length) return '없음'
  return WEEKDAY_ORDER.filter((weekday) => offDays.includes(weekday))
    .map((weekday) => `${WEEKDAYS[weekday]}요일`)
    .join(', ')
}

export default function Settings() {
  const state = useStore()
  const { costWarn } = usePrefs()
  const { go, open } = useUi()
  const [sheet, setSheet] = useState<SettingSheetKind | null>(null)
  const { settings, channels } = state
  const goal = Number(settings.goal ?? 0)

  return (
    <>
      <section className="rd-set-hd" aria-label="계정과 가게">
        <PageHeader title="설정" />
        <AccountCard />
        <StoreSwitcher onAdd={() => setSheet('addStore')} />
      </section>

      <div className="rd-stack" style={{ marginTop: 8 }}>
        <section className="rd-grp">
          <h2>영업</h2>
          <SettingRow
            label="영업 시간"
            value={`${settings.open || '11:00'} – ${settings.close}`}
            onClick={() => setSheet('hours')}
          />
          <SettingRow label="정기 휴무" value={describeOffDays(settings.offDays)} onClick={() => setSheet('offDays')} />
          <SettingRow label="임시 휴무" value="장부 달력에서" onClick={() => go('/ledger')} />
        </section>

        <section className="rd-grp">
          <h2>계산 기준</h2>
          <SettingRow
            label="하루 목표 매출"
            value={goal > 0 ? formatWon(goal) : `자동 ${formatWon(averageDailyRevenue(state))}`}
            onClick={() => setSheet('goal')}
          />
          <SettingRow label="원가율 경고 기준" value={`${costWarn}%`} onClick={() => setSheet('costWarn')} />
          <SettingRow
            label="판매 채널"
            value={channels.map(({ name }) => name).join(' · ')}
            onClick={() => setSheet('channels')}
          />
          <SettingRow
            label="테이블 수"
            value={settings.tables ? `${settings.tables}개` : '미입력'}
            onClick={() => setSheet('tables')}
          />
        </section>

        <NotificationSection />
        <DataSection onOpenSheet={setSheet} />

        <div className="rd-ver">
          <img src="/img/mascot.webp" width="44" height="56" alt="" />
          <span>
            <span translate="no">domain</span> v1.0 ·{' '}
            <button onClick={() => open({ kind: 'doc', doc: 'terms' })}>이용약관</button> ·{' '}
            <button onClick={() => open({ kind: 'doc', doc: 'privacy' })}>개인정보처리방침</button>
          </span>
        </div>
      </div>

      {sheet && <SettingSheet kind={sheet} onClose={() => setSheet(null)} />}
    </>
  )
}
