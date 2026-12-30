import { useRef } from 'react'
import BizTypeGrid from '../../components/BizTypeGrid'
import { BIZ_TYPES } from '../../data/templates'
import { useStore } from '../../state/store'
import type { BizKey } from '../../types'
import type { OnboardingForm } from './createStore'

interface Props {
  form: OnboardingForm
  onChange: (changes: Partial<OnboardingForm>) => void
  onStartBlank: () => void
}

export default function BizTypeStep({ form, onChange, onStartBlank }: Props) {
  const { onboarded } = useStore()
  const examplesRef = useRef<HTMLDivElement>(null)
  const selected = BIZ_TYPES.find(({ key }) => key === form.bizType)

  const selectBizType = (bizType: BizKey) => {
    onChange({ bizType, bizSub: '' })
    requestAnimationFrame(() => examplesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  return (
    <>
      <h1>어떤 가게를 하시나요?</h1>
      <p className="sub">고르시면 비슷한 메뉴와 식자재를 미리 채워 드려요.</p>
      <BizTypeGrid selected={selected?.key ?? null} onSelect={selectBizType} />
      {selected && (
        <div className="biz-sub" ref={examplesRef}>
          <span>
            어떤 가게에 더 가까워요? <small>(선택)</small>
          </span>
          <div className="row">
            {selected.examples.map((example) => (
              <button
                key={example}
                className="chip"
                aria-pressed={form.bizSub === example}
                onClick={() => onChange({ bizSub: form.bizSub === example ? '' : example })}
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      )}
      <button className="how" onClick={onStartBlank}>
        템플릿 없이 빈 가게로 시작할게요
      </button>
      {onboarded && (
        <p className="hint" style={{ marginTop: 12 }}>
          이미 입력한 메뉴와 식자재는 그대로 둘게요.
        </p>
      )}
    </>
  )
}
