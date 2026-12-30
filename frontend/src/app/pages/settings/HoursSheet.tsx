import Sheet from '../../components/Sheet'
import { useStore } from '../../state/store'
import DoneButton from './DoneButton'
import { updateSettings } from './updateSettings'

export default function HoursSheet({ onClose }: { onClose: () => void }) {
  const { open: openTime, close: closeTime } = useStore().settings
  return (
    <Sheet title="영업 시간" onClose={onClose} foot={<DoneButton onClick={onClose} />}>
      <div className="rd-srow">
        <span>문 여는 시간</span>
        <input
          className="num"
          type="time"
          name="set-open"
          value={openTime || '11:00'}
          onChange={(event) => updateSettings({ open: event.target.value })}
          aria-label="영업 시작 시각"
        />
      </div>
      <div className="rd-srow">
        <span>
          문 닫는 시간<small>이 시각에 마감 정리 알림을 보내요</small>
        </span>
        <input
          className="num"
          type="time"
          name="set-close"
          value={closeTime}
          // 오늘 이미 알렸더라도 바뀐 시각에 다시 알린다
          onChange={(event) => updateSettings({ close: event.target.value, lastNotified: '' })}
          aria-label="영업 종료 시각"
        />
      </div>
    </Sheet>
  )
}
