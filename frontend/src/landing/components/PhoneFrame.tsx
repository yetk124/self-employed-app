import type { ReactNode } from 'react'

/** 실제 기기 모양의 틀. 상태 표시줄과 카메라 구멍은 화면 이미지에 들어 있다. */
export default function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="phone">
      <div className="phone-body">{children}</div>
    </div>
  )
}
