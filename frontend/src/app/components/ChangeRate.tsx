interface Props {
  current: number
  previous: number
}

/** 이전 기간 대비 증감률. 비교할 값이 없으면 표시하지 않는다. */
export function ChangeRate({ current, previous }: Props) {
  if (previous <= 0) return null
  const percent = Math.round(((current - previous) / previous) * 100)
  return <Change value={percent} text={`${Math.abs(percent)}%`} />
}

/** 비율끼리 비교할 때 쓰는 퍼센트포인트 차이 */
export function PointChange({ current, previous }: Props) {
  const diff = current - previous
  return <Change value={Math.abs(diff) < 0.05 ? 0 : diff} text={`${Math.abs(diff).toFixed(1)}%p`} zeroText="0%p" />
}

function Change({ value, text, zeroText = '0%' }: { value: number; text: string; zeroText?: string }) {
  if (value === 0) return <b className="num">– {zeroText}</b>
  return value > 0 ? <b className="rd-up num">▲ {text}</b> : <b className="rd-down num">▼ {text}</b>
}
