import { useRef, type InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string | number
  /** 쉼표를 뺀 숫자만 넘겨요 */
  onChange: (digits: string) => void
  unit?: string
}

/** 금액 입력: 숫자 키패드, 천 단위 쉼표, 오른쪽 단위 */
export default function MoneyInput({ value, onChange, unit = '원', className = 'inp', ...rest }: Props) {
  const ref = useRef<HTMLInputElement>(null)
  const shown = value === '' || value === 0 ? '' : Number(value).toLocaleString('ko-KR')

  const change = (raw: string, caret: number) => {
    const digits = raw.replace(/\D/g, '').slice(0, 11)
    const after = raw.slice(caret).replace(/\D/g, '').length
    onChange(digits && String(+digits))
    // 쉼표가 새로 들어가도 커서는 같은 숫자 옆에 두기
    requestAnimationFrame(() => {
      const el = ref.current
      if (!el) return
      let pos = el.value.length
      for (let left = after; left > 0 && pos > 0; pos--) if (/\d/.test(el.value[pos - 1])) left--
      el.setSelectionRange(pos, pos)
    })
  }

  return (
    <span className="money">
      <input
        {...rest}
        ref={ref}
        className={className + ' num'}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={shown}
        onChange={(e) => change(e.target.value, e.target.selectionStart ?? e.target.value.length)}
      />
      <i aria-hidden="true">{unit}</i>
    </span>
  )
}
