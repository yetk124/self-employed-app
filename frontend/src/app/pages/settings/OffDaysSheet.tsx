import Sheet from '../../components/Sheet'
import { WEEKDAY_ORDER, WEEKDAYS } from '../../lib/date'
import { useStore } from '../../state/store'
import DoneButton from './DoneButton'
import { updateSettings } from './updateSettings'

export default function OffDaysSheet({ onClose }: { onClose: () => void }) {
  const { offDays } = useStore().settings
  const toggle = (weekday: number) =>
    updateSettings({
      offDays: offDays.includes(weekday) ? offDays.filter((other) => other !== weekday) : [...offDays, weekday].sort(),
    })

  return (
    <Sheet title="정기 휴무" onClose={onClose} foot={<DoneButton onClick={onClose} />}>
      <p className="rd-foot" style={{ margin: '0 0 14px' }}>
        매주 쉬는 요일을 골라 주세요. 휴무일은 알림을 보내지 않고, 평균·예상 매출 계산에서 빠져요.
      </p>
      <div className="rd-wds">
        {WEEKDAY_ORDER.map((weekday) => (
          <button key={weekday} aria-pressed={offDays.includes(weekday)} onClick={() => toggle(weekday)}>
            {WEEKDAYS[weekday]}
          </button>
        ))}
      </div>
    </Sheet>
  )
}
