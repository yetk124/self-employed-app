import { toast } from '@/shared/toast'
import Sheet from '../components/Sheet'
import { dayStats, isOffDay, isRegularOff, toggleOffDay, type DayStats } from '../lib/calc'
import { classNames } from '../lib/classNames'
import { formatDay, todayKey } from '../lib/date'
import { formatWon } from '../lib/format'
import { store, useStore } from '../state/store'
import { useUi } from '../state/ui'

/** 장부에서 고른 날짜의 손익과 휴무 여부 */
export default function DaySheet({ date }: { date: string }) {
  const state = useStore()
  const { open, setSelectedDate } = useUi()
  const today = todayKey()
  const stats = dayStats(state, date)
  const hasSales = stats.count > 0
  const isFuture = date > today
  const isOff = !hasSales && isOffDay(state, date)
  const canEditSales = !isFuture && !isOff
  const dayLabel = `${date === today ? '오늘 · ' : ''}${formatDay(date)}`
  const editLabel = hasSales ? '판매 수정' : '판매 입력'

  const editSales = () => {
    setSelectedDate(date)
    open({ kind: 'sales' })
  }

  return (
    <Sheet
      title={dayLabel}
      foot={
        canEditSales && (
          <button className="btn primary block" onClick={editSales}>
            {editLabel}
          </button>
        )
      }
    >
      <div className="day-sheet">
        {isFuture && (
          <p className="hint" style={{ margin: '0 0 4px' }}>
            아직 오지 않은 날이에요. 쉬는 날이면 미리 표시해 두세요.
          </p>
        )}
        {canEditSales && (
          <div className="dayd2">
            <div className="row between">
              <span className="dayd-t">{dayLabel}</span>
              <button className="link" onClick={editSales}>
                {editLabel}
              </button>
            </div>
            {hasSales ? (
              <ProfitStatement stats={stats} />
            ) : (
              <p className="hint" style={{ margin: '6px 0 0' }}>
                {date === today
                  ? '아직 입력한 판매가 없어요. 영업이 끝나면 1분 만에 입력하세요.'
                  : '이날 입력한 판매가 없어요.'}
              </p>
            )}
          </div>
        )}
        {!hasSales && <OffDayToggle date={date} />}
      </div>
    </Sheet>
  )
}

function ProfitStatement({ stats }: { stats: DayStats }) {
  const deduction = stats.discount + stats.refund
  const isLoss = stats.profit < 0
  return (
    <div className="rc3 rc3-sm">
      <dl className="rc3-rows num">
        <div>
          <dt>
            매출 <small>{stats.count}개</small>
          </dt>
          <dd>{formatWon(stats.gross)}</dd>
        </div>
        {deduction > 0 && (
          <div>
            <dt>할인·환불</dt>
            <dd>− {formatWon(deduction)}</dd>
          </div>
        )}
        <div>
          <dt>식자재 원가</dt>
          <dd>− {formatWon(stats.cost)}</dd>
        </div>
        <div>
          <dt>채널 수수료</dt>
          <dd>− {formatWon(stats.fee)}</dd>
        </div>
      </dl>
      <div className="rc3-total">
        <span>{isLoss ? '손해' : '남은 돈'}</span>
        <b className={classNames('num', isLoss && 'loss')}>{formatWon(stats.profit)}</b>
      </div>
    </div>
  )
}

function offDayText(isOff: boolean, isRegular: boolean) {
  if (isOff) {
    return {
      title: '휴무일이에요',
      description: isRegular ? '정기 휴무 · 누르면 이날만 영업으로 바꿔요' : '임시 휴무 · 누르면 해제해요',
    }
  }
  return isRegular
    ? { title: '이날은 영업해요', description: '정기 휴무 요일 · 누르면 다시 휴무로' }
    : { title: '이날 휴무로 표시', description: '알림·평균·예상 매출 계산에서 빠져요' }
}

function OffDayToggle({ date }: { date: string }) {
  const state = useStore()
  const isOff = isOffDay(state, date)
  const { title, description } = offDayText(isOff, isRegularOff(state, date))

  const toggle = () => {
    store.update((draft) => toggleOffDay(draft, date))
    toast(isOff ? '휴무를 해제했어요.' : '휴무로 표시했어요.')
  }

  return (
    <button className={classNames('off-tg', isOff && 'on')} onClick={toggle}>
      <span className="grow">
        <b>{title}</b>
        <small>{description}</small>
      </span>
      <span className="toggle" role="switch" aria-checked={isOff} aria-hidden="true" />
    </button>
  )
}
