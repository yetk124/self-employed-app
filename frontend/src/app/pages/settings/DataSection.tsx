import { useState } from 'react'
import { track } from '@/shared/analytics'
import { toast } from '@/shared/toast'
import { api } from '../../api/client'
import { disconnect, isSynced } from '../../api/sync'
import { authApi } from '../../auth/auth'
import ConfirmButton from '../../components/ConfirmButton'
import { promptInstall } from '../../lib/pwa'
import { createEmptyStore } from '../../lib/seed'
import { clearStores } from '../../lib/stores'
import { store, useStore } from '../../state/store'
import { useUi } from '../../state/ui'
import SettingRow from './SettingRow'
import type { SettingSheetKind } from './SettingSheet'

export default function DataSection({ onOpenSheet }: { onOpenSheet: (kind: SettingSheetKind) => void }) {
  const { user } = useStore()
  const { go } = useUi()
  const [installMessage, setInstallMessage] = useState('')

  const clearSales = () => {
    store.update((draft) => {
      draft.sales = {}
      draft.adj = {}
    })
    toast('판매 기록을 비웠어요.')
  }

  const withdraw = async () => {
    if (isSynced()) {
      try {
        await api('/me', { method: 'DELETE' })
      } catch {
        toast('서버에서 기록을 지우지 못했어요. 잠시 후 다시 시도해 주세요.')
        return
      }
    }
    await authApi.signOut()
    track('withdraw')
    disconnect()
    clearStores()
    store.replace(createEmptyStore())
    go('/auth')
    toast('탈퇴했어요. 그동안 이용해 주셔서 고마워요.')
  }

  return (
    <section className="rd-grp">
      <h2>데이터</h2>
      <SettingRow label="업종 템플릿 다시 불러오기" onClick={() => onOpenSheet('template')} />
      <SettingRow
        label="홈 화면에 설치"
        description={installMessage}
        onClick={async () => setInstallMessage(await promptInstall())}
      />
      {!isSynced() && <SettingRow label="예시 데이터 넣기 (테스트용)" onClick={() => onOpenSheet('sample')} />}
      <ConfirmButton
        className="rd-srow act danger"
        confirmLabel={
          <span>
            정말 지울까요?
            <small>한 번 더 누르면 매출·지출 기록이 모두 지워져요</small>
          </span>
        }
        onConfirm={clearSales}
      >
        <span>
          판매 기록 모두 지우기
          <small>메뉴·식자재·고정비는 그대로 남아요</small>
        </span>
      </ConfirmButton>
      {user && (
        <ConfirmButton
          className="rd-srow act mute"
          confirmLabel={
            <span className="warn">
              정말 탈퇴할까요?
              <small>한 번 더 누르면 계정과 모든 기록이 지워지고 되돌릴 수 없어요</small>
            </span>
          }
          onConfirm={withdraw}
        >
          <span>
            회원 탈퇴
            <small>계정과 모든 가게 기록이 삭제돼요</small>
          </span>
        </ConfirmButton>
      )}
    </section>
  )
}
