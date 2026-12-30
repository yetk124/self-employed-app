import type { CSSProperties } from 'react'
import type { useMonth } from '../state/useMonth'
import Icon from './Icon'

export default function MonthNav({ month, style }: { month: ReturnType<typeof useMonth>; style?: CSSProperties }) {
  return (
    <div className="rd-mnav" style={style}>
      <button onClick={() => month.move(-1)} aria-label="이전 달">
        <Icon name="left" />
      </button>
      <span className="num">
        {month.year}년 {month.monthLabel}
      </span>
      <button onClick={() => month.move(1)} aria-label="다음 달" disabled={month.isCurrent}>
        <Icon name="right" />
      </button>
    </div>
  )
}
