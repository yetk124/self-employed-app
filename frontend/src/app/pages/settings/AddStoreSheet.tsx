import { useState } from 'react'
import { toast } from '@/shared/toast'
import BizTypeGrid from '../../components/BizTypeGrid'
import Sheet from '../../components/Sheet'
import { addStore } from '../../lib/stores'
import { useUi } from '../../state/ui'
import type { BizKey } from '../../types'

export default function AddStoreSheet({ onClose }: { onClose: () => void }) {
  const { go } = useUi()
  const [name, setName] = useState('')
  const [bizType, setBizType] = useState<BizKey>('hansik')
  const [isSaving, setIsSaving] = useState(false)
  const hasName = !!name.trim()

  const save = async () => {
    setIsSaving(true)
    try {
      await addStore(name, bizType)
      onClose()
      go('/manage')
      toast('새 가게를 만들었어요. 가격을 내 가게 기준으로 고쳐 주세요.')
    } catch {
      setIsSaving(false)
      toast('가게를 만들지 못했어요. 잠시 후 다시 시도해 주세요.')
    }
  }

  const saveLabel = hasName ? '가게 만들기' : '가게 이름을 넣어 주세요'

  return (
    <Sheet
      title="가게 추가"
      onClose={onClose}
      foot={
        <button className="rd-cta" disabled={isSaving || !hasName} onClick={() => void save()}>
          {isSaving ? '만드는 중…' : saveLabel}
        </button>
      }
    >
      <div className="rd-srow">
        <span>가게 이름</span>
        <input
          style={{ width: 180, textAlign: 'left' }}
          name="new-store"
          autoComplete="off"
          value={name}
          placeholder="예) 2호점"
          onChange={(event) => setName(event.target.value)}
          aria-label="새 가게 이름"
        />
      </div>
      <p className="rd-foot" style={{ margin: '10px 0' }}>
        업종을 고르면 메뉴·식자재 샘플로 시작해요. 지금 가게 기록은 그대로 남고, 설정 맨 위에서 언제든 바꿀 수 있어요.
      </p>
      <BizTypeGrid selected={bizType} onSelect={setBizType} compact />
    </Sheet>
  )
}
