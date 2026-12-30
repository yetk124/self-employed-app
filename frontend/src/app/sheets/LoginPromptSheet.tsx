import Sheet from '../components/Sheet'
import SocialButtons from '../components/SocialButtons'
import { useUi } from '../state/ui'
import { useSocialLogin } from '../state/useSocialLogin'

export default function LoginPromptSheet() {
  const { skipLogin, openAuth } = useUi()
  const login = useSocialLogin()
  return (
    <Sheet title="오늘 기록, 안전하게 보관할까요?" onClose={skipLogin}>
      <div style={{ textAlign: 'center', padding: '4px 0 8px' }}>
        <img src="/img/mascot-happy.webp" width="84" height="107" alt="" style={{ margin: '0 auto 10px' }} />
        <p style={{ margin: '0 0 18px', color: 'var(--hwp-color-text-secondary)' }}>
          지금은 이 휴대폰에만 저장돼 있어요.
          <br />
          로그인하면 휴대폰을 바꿔도 그대로 이어져요.
        </p>
        <SocialButtons onOauth={login} onEmail={() => openAuth({ mode: 'email', tab: 'signup' })} />
        <button className="rd-plain" onClick={skipLogin}>
          나중에 할게요
        </button>
      </div>
    </Sheet>
  )
}
