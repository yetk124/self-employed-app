import { useState } from 'react'
import { toast } from '@/shared/toast'
import BizTypeGrid from '../../components/BizTypeGrid'
import ConfirmButton from '../../components/ConfirmButton'
import Sheet from '../../components/Sheet'
import { BIZ_TEMPLATES } from '../../data/templates'
import { createFromTemplate } from '../../lib/seed'
import { resetMenuChecked } from '../../lib/starter'
import { store } from '../../state/store'
import { useUi } from '../../state/ui'
import type { BizKey } from '../../types'

export default function TemplateSheet({ onClose }: { onClose: () => void }) {
  const { go } = useUi()
  const [selected, setSelected] = useState<BizKey | null>(null)

  const apply = (bizType: BizKey) => {
    resetMenuChecked()
    const current = store.get()
    const template = createFromTemplate(bizType)
    store.replace({
      ...template,
      user: current.user,
      onboarded: current.onboarded,
      settings: { ...template.settings, store: current.settings.store || template.settings.store },
    })
    onClose()
    go('/manage')
    toast(`${BIZ_TEMPLATES[bizType].label} 템플릿을 불러왔어요. 가격을 내 가게 기준으로 고쳐 주세요.`)
  }

  return (
    <Sheet
      title="업종 템플릿 다시 불러오기"
      onClose={onClose}
      foot={
        selected ? (
          <ConfirmButton
            key={selected}
            className="rd-cta"
            confirmLabel="한 번 더 누르면 지금 기록이 지워져요"
            onConfirm={() => apply(selected)}
          >
            {BIZ_TEMPLATES[selected].label} 템플릿으로 바꾸기
          </ConfirmButton>
        ) : (
          <button className="rd-cta" disabled>
            업종을 골라 주세요
          </button>
        )
      }
    >
      <p className="rd-foot" style={{ margin: '0 0 14px', color: 'var(--rd-coral-t)' }}>
        지금 메뉴·식자재·판매 기록이 모두 사라지고 샘플로 바뀌어요.
      </p>
      <BizTypeGrid selected={selected} onSelect={setSelected} compact />
    </Sheet>
  )
}
