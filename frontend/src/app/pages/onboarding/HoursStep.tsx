import Toggle from '../../components/Toggle'
import type { OnboardingForm } from './createStore'

interface Props {
  form: OnboardingForm
  onChange: (changes: Partial<OnboardingForm>) => void
}

export default function HoursStep({ form, onChange }: Props) {
  return (
    <>
      <h1>영업 시간을 알려 주세요</h1>
      <p className="sub">닫는 시간에 오늘 판매 정리 알림을 보내 드려요.</p>
      <div className="grid2">
        <label className="field">
          <span>영업 시작 시각</span>
          <input
            autoComplete="off"
            name="ob-open"
            className="inp num"
            type="time"
            value={form.openTime}
            onChange={(event) => onChange({ openTime: event.target.value })}
          />
        </label>
        <label className="field">
          <span>영업 종료 시각</span>
          <input
            autoComplete="off"
            name="ob-close"
            className="inp num"
            type="time"
            value={form.closeTime}
            onChange={(event) => onChange({ closeTime: event.target.value })}
          />
        </label>
      </div>
      <div className="row between" style={{ marginTop: 16 }}>
        <span style={{ color: 'var(--hwp-color-foreground)', fontWeight: 500 }}>정리 알림 받기</span>
        <Toggle on={form.notify} onClick={() => onChange({ notify: !form.notify })} label="정리 알림" />
      </div>
    </>
  )
}
