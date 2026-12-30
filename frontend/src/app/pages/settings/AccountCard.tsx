import { toast } from '@/shared/toast'
import { disconnect, isSynced } from '../../api/sync'
import { authApi, PROVIDER_LABELS } from '../../auth/auth'
import ConfirmButton from '../../components/ConfirmButton'
import Icon from '../../components/Icon'
import { createEmptyStore } from '../../lib/seed'
import { clearStores } from '../../lib/stores'
import { store, useStore } from '../../state/store'
import { useUi } from '../../state/ui'

export default function AccountCard() {
  const { user } = useStore()
  const { openAuth, go } = useUi()

  const logout = async () => {
    await authApi.signOut()
    const wasSynced = isSynced()
    disconnect()
    if (wasSynced) {
      // 서버에 저장된 기록이라 기기에서는 지워 다른 사람이 볼 수 없게 한다
      clearStores()
      store.replace(createEmptyStore())
    } else {
      store.update((draft) => {
        draft.user = null
      })
    }
    go(wasSynced ? '/auth' : '/')
    toast('로그아웃했어요.')
  }

  if (!user) {
    return (
      <button className="rd-me" onClick={() => openAuth()}>
        <img src="/img/mascot.webp" width="52" height="52" alt="" />
        <div style={{ flex: 1 }}>
          <div className="nm">로그인하고 기록 저장하기</div>
          <div className="em">카카오 · 구글 · 이메일</div>
        </div>
        <Icon name="right" width={20} height={20} style={{ color: 'var(--rd-faint)' }} />
      </button>
    )
  }
  return (
    <div className="rd-me">
      <img src="/img/mascot-happy.webp" width="52" height="52" alt="" />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="nm">{user.name || '사장'} 사장님</div>
        <div className="em">
          <span className={`rd-prov ${user.provider}`}>{PROVIDER_LABELS[user.provider]}</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</span>
        </div>
      </div>
      <ConfirmButton className="ghost" confirmLabel="한 번 더" onConfirm={logout}>
        로그아웃
      </ConfirmButton>
    </div>
  )
}
