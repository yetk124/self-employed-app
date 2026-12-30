import type { MouseEvent } from 'react'
import type { DocKey } from '../../data/docs'
import { useUi } from '../../state/ui'
import type { Agreements } from './credentials'

const REQUIRED_DOCS: { key: DocKey; label: string }[] = [
  { key: 'terms', label: '이용약관' },
  { key: 'privacy', label: '개인정보 수집·이용' },
]

interface Props {
  agreements: Agreements
  error?: string
  onChange: (agreements: Agreements) => void
}

export default function AgreementFields({ agreements, error, onChange }: Props) {
  const { open } = useUi()
  const { terms, privacy, marketing } = agreements

  const agreeAll = (checked: boolean) => onChange({ terms: checked, privacy: checked, marketing: checked })
  const showDoc = (event: MouseEvent, doc: DocKey) => {
    event.preventDefault()
    open({ kind: 'doc', doc })
  }

  return (
    <>
      <div className="agrees">
        <label className="agree all">
          <input
            type="checkbox"
            checked={terms && privacy && marketing}
            onChange={(event) => agreeAll(event.target.checked)}
          />
          <span className="grow">전체 동의</span>
        </label>
        {REQUIRED_DOCS.map(({ key, label }) => (
          <label className="agree" key={key}>
            <input
              type="checkbox"
              checked={agreements[key]}
              onChange={(event) => onChange({ ...agreements, [key]: event.target.checked })}
            />
            <span className="grow">
              <span className="req">[필수]</span> {label}
            </span>
            <button type="button" className="view-doc" onClick={(event) => showDoc(event, key)}>
              보기
            </button>
          </label>
        ))}
        <label className="agree">
          <input
            type="checkbox"
            checked={marketing}
            onChange={(event) => onChange({ ...agreements, marketing: event.target.checked })}
          />
          <span className="grow">
            <span className="opt">[선택]</span> 이벤트·혜택 알림 받기
          </span>
        </label>
      </div>
      <p className="ferr bad" style={{ margin: '6px 0 0' }}>
        {error}
      </p>
    </>
  )
}
