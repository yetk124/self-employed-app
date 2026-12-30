import { useState, type ReactNode } from 'react'

interface Props {
  className: string
  /** 한 번 눌렀을 때 바뀌는 문구 */
  confirmLabel: ReactNode
  onConfirm: () => void
  children: ReactNode
}

/** 삭제·탈퇴처럼 되돌릴 수 없는 동작에 쓰는, 두 번 눌러야 실행되는 버튼 */
export default function ConfirmButton({ className, confirmLabel, onConfirm, children }: Props) {
  const [isArmed, setIsArmed] = useState(false)
  return (
    <button className={className} onClick={() => (isArmed ? onConfirm() : setIsArmed(true))}>
      {isArmed ? confirmLabel : children}
    </button>
  )
}
