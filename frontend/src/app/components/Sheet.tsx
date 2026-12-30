import { useEffect, useState, type ReactNode, type Ref } from 'react'
import { useUi } from '../state/ui'
import Icon from './Icon'

interface Props {
  title: string
  children: ReactNode
  foot?: ReactNode
  /** 저장하지 않은 입력이 있는지. true 면 닫기 전에 확인한다. */
  dirty?: boolean
  /** 화면 안에서 직접 여닫는 시트에만 넘긴다. 없으면 UiProvider 가 띄운 시트를 닫는다. */
  onClose?: () => void
  bodyRef?: Ref<HTMLDivElement>
}

export default function Sheet({ title, children, foot, dirty = false, onClose, bodyRef }: Props) {
  const ui = useUi()
  const close = onClose ?? ui.close
  const [isAsking, setIsAsking] = useState(false)
  const requestClose = () => (dirty ? setIsAsking(true) : close())

  // UiProvider 의 Esc 처리가 입력 중인 시트를 바로 닫지 않도록 캡처 단계에서 먼저 받는다
  useEffect(() => {
    if (!dirty) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopImmediatePropagation()
      setIsAsking(true)
    }
    addEventListener('keydown', handleKeyDown, true)
    return () => removeEventListener('keydown', handleKeyDown, true)
  }, [dirty])

  return (
    <div className="mask" onClick={(event) => event.target === event.currentTarget && requestClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sh-head">
          <h2>{title}</h2>
          <button className="x" onClick={requestClose} aria-label="닫기">
            <Icon name="close" width={20} height={20} />
          </button>
        </div>
        <div className="sh-body" ref={bodyRef}>
          {children}
        </div>
        {isAsking ? (
          <div className="sh-foot sh-ask" role="alertdialog" aria-label="저장하지 않고 나갈까요?">
            <p>저장하지 않고 나가면 입력한 내용이 사라져요.</p>
            <button className="btn" onClick={close}>
              나가기
            </button>
            <button className="btn primary" style={{ flex: 1 }} autoFocus onClick={() => setIsAsking(false)}>
              계속 입력하기
            </button>
          </div>
        ) : (
          foot && <div className="sh-foot">{foot}</div>
        )}
      </div>
    </div>
  )
}
