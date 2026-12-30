import { useEffect, useState, type ReactNode, type Ref } from 'react'
import { useUi } from '../state/ui'
import Icon from './Icon'

interface Props {
  title: string
  children: ReactNode
  foot?: ReactNode
  /** 저장 안 한 입력이 있으면 true. 닫기 전에 한 번 물어봐요 */
  dirty?: boolean
  bodyRef?: Ref<HTMLDivElement>
}

/** 아래에서 올라오는 창. 바깥(어두운 부분)을 누르면 닫혀요. */
export default function Sheet({ title, children, foot, dirty = false, bodyRef }: Props) {
  const { close } = useUi()
  const [asking, setAsking] = useState(false)
  const leave = () => (dirty ? setAsking(true) : close())

  // Esc 로 닫을 때도 입력하던 내용을 지켜요 (UiProvider 의 Esc 처리보다 먼저 받기)
  useEffect(() => {
    if (!dirty) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      setAsking(true)
    }
    addEventListener('keydown', onKey, true)
    return () => removeEventListener('keydown', onKey, true)
  }, [dirty])

  return (
    <div className="mask" onClick={(e) => e.target === e.currentTarget && leave()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sh-head">
          <h2>{title}</h2>
          <button className="x" onClick={leave} aria-label="닫기">
            <Icon name="x" width={20} height={20} />
          </button>
        </div>
        <div className="sh-body" ref={bodyRef}>
          {children}
        </div>
        {asking ? (
          <div className="sh-foot sh-ask" role="alertdialog" aria-label="저장하지 않고 나갈까요?">
            <p>저장하지 않고 나가면 입력한 내용이 사라져요.</p>
            <button className="btn" onClick={close}>
              나가기
            </button>
            <button className="btn primary" style={{ flex: 1 }} autoFocus onClick={() => setAsking(false)}>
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
