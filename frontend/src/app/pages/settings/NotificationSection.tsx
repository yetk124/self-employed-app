import { toast } from '@/shared/toast'
import Toggle from '../../components/Toggle'
import { prefs, usePrefs } from '../../lib/prefs'
import { requestNotificationPermission } from '../../lib/pwa'
import { useStore } from '../../state/store'
import { updateSettings } from './updateSettings'

export default function NotificationSection() {
  const { notify, close } = useStore().settings
  const { costWarn, warnAlert } = usePrefs()

  const toggleClosingReminder = async () => {
    updateSettings({ notify: !notify })
    if (notify) return
    const permission = await requestNotificationPermission()
    toast(permission === 'granted' ? `매일 ${close}에 알려드려요.` : '휴대폰 알림이 꺼져 있어 앱 안에서만 알려드려요.')
  }

  return (
    <section className="rd-grp">
      <h2>알림</h2>
      <div className="rd-srow">
        <span>
          마감 정리 알림
          <small>영업 종료 {close}에 판매 입력 알림</small>
        </span>
        <Toggle on={notify} label="마감 정리 알림" onClick={() => void toggleClosingReminder()} />
      </div>
      <div className="rd-srow">
        <span>
          원가율 경고 알림
          <small>원가율이 {costWarn}%를 넘은 메뉴를 알림에 띄워요</small>
        </span>
        <Toggle on={warnAlert} label="원가율 경고 알림" onClick={() => prefs.set({ warnAlert: !warnAlert })} />
      </div>
    </section>
  )
}
