import { toast } from '@/shared/toast'
import Sheet from '../../components/Sheet'
import { createSampleStore } from '../../lib/sample'
import { store } from '../../state/store'
import { useUi } from '../../state/ui'

export default function SampleSheet({ onClose }: { onClose: () => void }) {
  const { go } = useUi()
  const fill = () => {
    store.replace(createSampleStore(store.get()))
    onClose()
    go('/')
    toast('예시 데이터를 넣었어요.')
  }

  return (
    <Sheet
      title="예시 데이터 넣기"
      onClose={onClose}
      foot={
        <button className="rd-cta" onClick={fill}>
          예시 데이터로 바꾸기
        </button>
      }
    >
      <p className="rd-foot" style={{ margin: 0, fontSize: 13.5 }}>
        화면 확인용이에요. 한식 메뉴 4개, 최근 두 달 판매, 고정비, 영수증으로 채워요. 지금 기록은 사라지고, 판매 기록
        비우기나 템플릿 다시 불러오기로 지울 수 있어요.
      </p>
    </Sheet>
  )
}
