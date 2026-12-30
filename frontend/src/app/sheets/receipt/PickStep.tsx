import type { ChangeEvent, ReactNode } from 'react'
import { hasServer } from '../../api/client'
import Icon from '../../components/Icon'
import { useUi } from '../../state/ui'

interface Props {
  error: string
  onSelectFile: (file: File) => void
  onPasteText: () => void
  onTrySample: () => void
}

export default function PickStep({ error, onSelectFile, onPasteText, onTrySample }: Props) {
  const { open } = useUi()
  const selectFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) onSelectFile(file)
  }

  return (
    <>
      {hasServer ? (
        <div className="rc-pick">
          <label htmlFor="rc-cam" className="main">
            <Icon name="camera" />
            <b>영수증 찍기</b>
          </label>
          <label htmlFor="rc-album">
            <Icon name="photo" />
            <b>앨범에서 고르기</b>
          </label>
        </div>
      ) : (
        <div className="rc-off">
          <b>지금은 체험 모드예요</b>
          <span>사진 인식은 서버가 연결되면 열려요. 예시 영수증으로 먼저 써 보세요.</span>
        </div>
      )}
      {/* capture 를 주면 휴대폰에서 앨범을 고를 수 없어 입력을 둘로 나눈다 */}
      <input type="file" id="rc-cam" accept="image/*" capture="environment" hidden onChange={selectFile} />
      <input type="file" id="rc-album" accept="image/*" hidden onChange={selectFile} />
      <div className="opts">
        <Option
          icon={<Icon name="text" />}
          title="글자로 붙여넣기"
          description="복사해 둔 영수증 내용을 붙여 넣어요"
          onClick={onPasteText}
        />
        <Option
          icon={<Icon name="receipt" strokeWidth={1.8} strokeLinejoin="round" />}
          title="예시 영수증으로 해보기"
          description="찍기 전에 어떻게 되는지 미리 봐요"
          onClick={onTrySample}
        />
      </div>
      <button className="how" onClick={() => open({ kind: 'receiptGuide' })}>
        처음이라면 사용법 보기
      </button>
      {error && (
        <div className="banner">
          <div>
            <b className="warn-t">인식하지 못했어요.</b>
            <br />
            {error}
          </div>
        </div>
      )}
    </>
  )
}

interface OptionProps {
  icon: ReactNode
  title: string
  description: string
  onClick: () => void
}

function Option({ icon, title, description, onClick }: OptionProps) {
  return (
    <button className="opt" onClick={onClick}>
      <span className="opt-i">{icon}</span>
      <span className="opt-t">
        <b>{title}</b>
        <small>{description}</small>
      </span>
      <Icon name="chevronThin" className="chev" />
    </button>
  )
}
