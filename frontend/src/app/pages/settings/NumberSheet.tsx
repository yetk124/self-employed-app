import { useState } from 'react'
import MoneyInput from '../../components/MoneyInput'
import Sheet from '../../components/Sheet'

interface Props {
  title: string
  unit: string
  /** 0 이면 빈 칸으로 시작한다. */
  initialValue: number
  placeholder: string
  description: string
  onSave: (value: number) => void
  onClose: () => void
}

/** 숫자 하나를 입력받는 설정 창 */
export default function NumberSheet({ title, unit, initialValue, placeholder, description, onSave, onClose }: Props) {
  const [digits, setDigits] = useState(initialValue > 0 ? String(initialValue) : '')
  const save = () => {
    onSave(Number(digits))
    onClose()
  }
  return (
    <Sheet
      title={title}
      onClose={onClose}
      foot={
        <button className="rd-cta" onClick={save}>
          저장
        </button>
      }
    >
      <div className="rd-bigin">
        <MoneyInput
          name="set-num"
          className=""
          value={digits}
          unit={unit}
          placeholder={placeholder}
          onChange={setDigits}
          aria-label="값"
        />
      </div>
      <p className="rd-foot">{description}</p>
    </Sheet>
  )
}
