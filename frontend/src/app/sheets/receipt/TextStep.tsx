interface Props {
  text: string
  onChange: (text: string) => void
  onCancel: () => void
  onSubmit: () => void
}

export default function TextStep({ text, onChange, onCancel, onSubmit }: Props) {
  return (
    <>
      <label className="field">
        <span>영수증 글자</span>
        <textarea
          autoFocus
          autoComplete="off"
          name="rc-ta"
          className="ta"
          placeholder="예: 양파 3kg 6,900…"
          value={text}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn" onClick={onCancel}>
          취소
        </button>
        <button className="btn primary" style={{ flex: 1 }} onClick={onSubmit}>
          품목 읽기
        </button>
      </div>
    </>
  )
}
