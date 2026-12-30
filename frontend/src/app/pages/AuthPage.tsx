import { useState } from 'react'
import { useNavigate } from 'react-router'
import { IS_MOCK_AUTH } from '../auth/auth'
import Icon from '../components/Icon'
import SocialButtons from '../components/SocialButtons'
import { useStore } from '../state/store'
import { returnPath, useUi } from '../state/ui'
import { useSocialLogin } from '../state/useSocialLogin'
import EmailAuth from './auth/EmailAuth'
import { EMPTY_CREDENTIALS } from './auth/credentials'

export default function AuthPage() {
  const { onboarded } = useStore()
  const { auth, setAuth } = useUi()
  const navigate = useNavigate()
  // 첫 화면으로 돌아갔다 와도 입력한 값이 남아 있도록 여기서 보관한다
  const [credentials, setCredentials] = useState(EMPTY_CREDENTIALS)
  const isEmail = auth.mode === 'email'

  const leave = () => {
    if (isEmail) setAuth({ mode: 'main' })
    else navigate(returnPath(auth.from))
  }

  return (
    <>
      <header className="top">
        {/* 처음 온 사용자는 돌아갈 화면이 없다 */}
        {isEmail || onboarded ? (
          <button className="iconbtn" onClick={leave} aria-label="뒤로">
            <Icon name="left" />
          </button>
        ) : (
          <span style={{ height: 40 }} />
        )}
        <span />
        <span style={{ width: 40 }} />
      </header>
      {isEmail ? (
        <EmailAuth credentials={credentials} onChange={(changes) => setCredentials({ ...credentials, ...changes })} />
      ) : (
        <Welcome onContinue={leave} />
      )}
    </>
  )
}

function Welcome({ onContinue }: { onContinue: () => void }) {
  const { onboarded, user } = useStore()
  const { setAuth } = useUi()
  const navigate = useNavigate()
  const login = useSocialLogin()

  return (
    <div className="auth">
      <img className="pet" src="/img/mascot-happy.webp" width="132" height="168" alt="" />
      <img className="logo" src="/img/logo.png" width="455" height="102" alt="domain" />
      <h1>오늘 장사, 얼마 남았을까요?</h1>
      <p className="sub">
        판매 개수만 누르면
        <br />
        재료비와 수수료를 뺀 진짜 이익을 알려 드려요.
      </p>
      {!user && (
        <button className="btn primary block" onClick={onboarded ? onContinue : () => navigate('/onboarding')}>
          {onboarded ? '로그인 없이 계속 쓰기' : '가입 없이 바로 써보기'}
        </button>
      )}
      <div className="or">기록을 안전하게 보관하려면</div>
      <SocialButtons onOauth={login} onEmail={() => setAuth({ mode: 'email', tab: 'signup' })} />
      <p className="auth-login">
        이미 이메일로 가입했나요?
        <button className="link" onClick={() => setAuth({ mode: 'email', tab: 'login' })}>
          이메일 로그인
        </button>
      </p>
      {IS_MOCK_AUTH && (
        <p className="mode">지금은 체험 모드예요. 실제 카카오·구글 연결 없이 이 기기 안에서만 로그인돼요.</p>
      )}
    </div>
  )
}
