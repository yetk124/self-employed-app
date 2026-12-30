import type { KeyboardEvent } from 'react'
import type { OnboardingForm } from './createStore'

interface Props {
  form: OnboardingForm
  onChange: (changes: Partial<OnboardingForm>) => void
  onSubmit: () => void
}

export default function NameStep({ form, onChange, onSubmit }: Props) {
  const submitOnEnter = (event: KeyboardEvent) => {
    // 한글을 조합하는 중에 누른 Enter 는 글자 확정이라 넘기지 않는다
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) onSubmit()
  }

  return (
    <>
      <h1>가게 이름을 알려 주세요</h1>
      <p className="sub">장부와 알림에 표시돼요.</p>
      <label className="field">
        <span>가게 이름</span>
        <input
          autoFocus
          autoComplete="off"
          name="ob-store"
          className="inp"
          maxLength={20}
          value={form.name}
          placeholder="예: 월곡 김치찌개…"
          onChange={(event) => onChange({ name: event.target.value })}
          onKeyDown={submitOnEnter}
        />
      </label>
    </>
  )
}
