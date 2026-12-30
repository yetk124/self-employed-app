import { useRef, type ChangeEvent, type InputHTMLAttributes } from 'react'
import { formatNumber } from '../lib/format'

const MAX_DIGITS = 11

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string | number
  /** 쉼표를 뺀 숫자 문자열을 넘긴다. */
  onChange: (digits: string) => void
  unit?: string
}

const onlyDigits = (text: string) => text.replace(/\D/g, '')

/** 뒤쪽 숫자 개수가 digitsAfter 가 되는 커서 위치 */
function findCaret(text: string, digitsAfter: number) {
  let position = text.length
  while (position > 0 && onlyDigits(text.slice(position)).length < digitsAfter) position--
  return position
}

/** 천 단위 쉼표와 단위를 보여 주는 숫자 입력 */
export default function MoneyInput({ value, onChange, unit = '원', className = 'inp', ...rest }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleChange = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const digits = onlyDigits(target.value).slice(0, MAX_DIGITS)
    const digitsAfterCaret = onlyDigits(target.value.slice(target.selectionStart ?? target.value.length)).length
    onChange(digits && String(Number(digits)))

    // 쉼표가 추가되거나 빠져도 커서가 같은 숫자 옆에 있도록 렌더링 뒤에 옮긴다
    requestAnimationFrame(() => {
      const input = inputRef.current
      if (!input) return
      const caret = findCaret(input.value, digitsAfterCaret)
      input.setSelectionRange(caret, caret)
    })
  }

  return (
    <span className="money">
      <input
        {...rest}
        ref={inputRef}
        className={`${className} num`}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={Number(value) ? formatNumber(Number(value)) : ''}
        onChange={handleChange}
      />
      <i aria-hidden="true">{unit}</i>
    </span>
  )
}
