import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from '@/shared/toast'
import { AUTH_MOCK, Auth, PROV, emailOk, pwOk } from '../auth/auth'
import Icon from '../components/Icon'
import SocialButtons from '../components/SocialButtons'
import { store, useStore } from '../state/store'
import { useUi } from '../state/ui'

type Err = Partial<Record<'email' | 'pw' | 'agree' | 'form', string>>

/** 로그인·가입: 카카오 · 구글 · 이메일 */
export default function AuthPage() {
  const S = useStore()
  const nav = useNavigate()
  const { auth, setAuth, signedIn, open } = useUi()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [agree, setAgreeState] = useState({ terms: false, privacy: false, mkt: false })
  const [err, setErr] = useState<Err>({})
  const [busy, setBusy] = useState(false)

  const setAgree = (a: typeof agree) => {
    setAgreeState(a)
    if (a.terms && a.privacy) setErr((x) => ({ ...x, agree: '' }))
  }

  const leave = () => {
    if (auth.mode === 'email') {
      setAuth({ mode: 'main' })
      setErr({})
      return
    }
    nav(auth.from && !['/auth', '/onboarding'].includes(auth.from) ? auth.from : '/')
  }

  const oauth = async (p: 'kakao' | 'google') => {
    try {
      const r = await Auth.oauth(p, !!store.get().onboarded)
      if (r && 'user' in r) {
        if (AUTH_MOCK) toast(`체험 모드라 실제 ${PROV[p]} 연결 없이 로그인했어요.`)
        signedIn(r.user, r.isNew)
      }
    } catch {
      toast(`${PROV[p]} 로그인에 실패했어요. 잠시 후 다시 시도해 주세요.`)
    }
  }

  // 처음 온 사람은 돌아갈 화면이 없어서 뒤로 버튼을 보여주지 않아요
  const canLeave = auth.mode === 'email' || S.onboarded
  const back = (
    <header className="top">
      {canLeave ? (
        <button className="iconbtn" onClick={leave} aria-label="뒤로">
          <Icon name="l" />
        </button>
      ) : (
        <span style={{ height: 40 }} />
      )}
      <span />
      <span style={{ width: 40 }} />
    </header>
  )

  if (auth.mode === 'main')
    return (
      <>
        {back}
        <div className="auth">
          <img className="pet" src="/img/mascot-happy.webp" width="132" height="168" alt="" />
          <img className="logo" src="/img/logo.png" width="455" height="102" alt="domain" />
          <h1>오늘 장사, 얼마 남았을까요?</h1>
          <p className="sub">
            판매 개수만 누르면
            <br />
            재료비와 수수료를 뺀 진짜 이익을 알려 드려요.
          </p>
          {!S.user && (
            <button className="btn primary block" onClick={() => (S.onboarded ? leave() : nav('/onboarding'))}>
              {S.onboarded ? '로그인 없이 계속 쓰기' : '가입 없이 바로 써보기'}
            </button>
          )}
          <div className="or">기록을 안전하게 보관하려면</div>
          <SocialButtons onOauth={oauth} onEmail={() => setAuth({ mode: 'email', tab: 'signup' })} />
          <p className="auth-login">
            이미 이메일로 가입했나요?
            <button className="link" onClick={() => setAuth({ mode: 'email', tab: 'login' })}>
              이메일 로그인
            </button>
          </p>
          {AUTH_MOCK && (
            <p className="mode">지금은 체험 모드예요. 실제 카카오·구글 연결 없이 이 기기 안에서만 로그인돼요.</p>
          )}
        </div>
      </>
    )

  const su = auth.tab === 'signup',
    all = agree.terms && agree.privacy && agree.mkt

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const em = email.trim(),
      er: Err = {}
    if (!emailOk(em)) er.email = '이메일 형식을 확인해 주세요. 예: owner@example.com'
    if (su && !pwOk(pw)) er.pw = '비밀번호는 영문과 숫자를 섞어 8자 이상으로 만들어 주세요.'
    if (!su && !pw) er.pw = '비밀번호를 입력해 주세요.'
    if (su && !(agree.terms && agree.privacy)) er.agree = '필수 항목에 동의해야 가입할 수 있어요.'
    if (Object.keys(er).length) {
      setErr(er)
      const first = er.email ? 'email' : er.pw ? 'password' : ''
      if (first) (e.target as HTMLFormElement).querySelector<HTMLInputElement>(`[name=${first}]`)?.focus()
      return
    }
    setBusy(true)
    setErr({})
    try {
      const r = su ? await Auth.signUp(em, pw, agree.mkt) : await Auth.signIn(em, pw)
      setBusy(false)
      if (r && 'confirm' in r) {
        setAuth({ mode: 'main' })
        toast(`${em}로 인증 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요.`)
        return
      }
      if (r) signedIn(r.user, r.isNew)
    } catch (x) {
      setBusy(false)
      setErr({ form: (x as Error).message || '잠시 후 다시 시도해 주세요.' })
    }
  }

  const reset = async () => {
    if (!emailOk(email)) return setErr({ email: '비밀번호를 재설정할 이메일을 먼저 입력해 주세요.' })
    try {
      await Auth.reset(email)
      toast(`${email}로 비밀번호 재설정 링크를 보냈어요.${AUTH_MOCK ? ' (체험 모드라 실제로 보내지는 않아요)' : ''}`)
    } catch {
      toast('메일을 보내지 못했어요. 이메일을 확인해 주세요.')
    }
  }

  return (
    <>
      {back}
      <div className="auth" style={{ paddingTop: 4 }}>
        <h1 style={{ marginTop: 0 }}>{su ? '이메일로 가입하기' : '이메일 로그인'}</h1>
        <div className="tabs2" role="tablist">
          <button role="tab" aria-selected={su} onClick={() => (setAuth({ tab: 'signup' }), setErr({}))}>
            회원가입
          </button>
          <button role="tab" aria-selected={!su} onClick={() => (setAuth({ tab: 'login' }), setErr({}))}>
            로그인
          </button>
        </div>
        <form className="form" noValidate onSubmit={submit}>
          <label className="field">
            <span>이메일</span>
            <input
              name="email"
              className="inp"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              placeholder="owner@example.com"
              aria-invalid={!!err.email}
              spellCheck={false}
              autoCapitalize="off"
              onChange={(e) => (setEmail(e.target.value), setErr((x) => ({ ...x, email: '' })))}
            />
            <small className="ferr bad">{err.email}</small>
          </label>
          <label className="field" style={{ marginTop: 6 }}>
            <span>비밀번호</span>
            <span className="pw">
              <input
                name="password"
                className="inp"
                type={showPw ? 'text' : 'password'}
                autoComplete={su ? 'new-password' : 'current-password'}
                value={pw}
                placeholder="비밀번호"
                aria-invalid={!!err.pw}
                onChange={(e) => (setPw(e.target.value), setErr((x) => ({ ...x, pw: '' })))}
              />
              <button type="button" onClick={() => setShowPw(!showPw)}>
                {showPw ? '숨기기' : '보기'}
              </button>
            </span>
            <small className={'ferr' + (err.pw ? ' bad' : '')}>
              {err.pw || (su ? '영문과 숫자를 섞어 8자 이상' : '')}
            </small>
          </label>
          {su ? (
            <>
              <div className="agrees">
                <label className="agree all">
                  <input
                    type="checkbox"
                    checked={all}
                    onChange={(e) =>
                      setAgree({ terms: e.target.checked, privacy: e.target.checked, mkt: e.target.checked })
                    }
                  />
                  <span className="grow">전체 동의</span>
                </label>
                {(
                  [
                    ['terms', '이용약관', true],
                    ['privacy', '개인정보 수집·이용', true],
                  ] as const
                ).map(([k, l]) => (
                  <label className="agree" key={k}>
                    <input
                      type="checkbox"
                      checked={agree[k]}
                      onChange={(e) => setAgree({ ...agree, [k]: e.target.checked })}
                    />
                    <span className="grow">
                      <span className="req">[필수]</span> {l}
                    </span>
                    <button
                      type="button"
                      className="view-doc"
                      onClick={(e) => {
                        e.preventDefault()
                        open({ kind: 'doc', doc: k })
                      }}
                    >
                      보기
                    </button>
                  </label>
                ))}
                <label className="agree">
                  <input
                    type="checkbox"
                    checked={agree.mkt}
                    onChange={(e) => setAgree({ ...agree, mkt: e.target.checked })}
                  />
                  <span className="grow">
                    <span className="opt">[선택]</span> 이벤트·혜택 알림 받기
                  </span>
                </label>
              </div>
              <p className="ferr bad" style={{ margin: '6px 0 0' }}>
                {err.agree}
              </p>
            </>
          ) : (
            <div style={{ textAlign: 'right', marginTop: 2 }}>
              <button type="button" className="link" style={{ fontSize: 'var(--hwp-font-headline-2)' }} onClick={reset}>
                비밀번호를 잊었어요
              </button>
            </div>
          )}
          {err.form && (
            <div className="banner">
              <div className="warn-t">{err.form}</div>
            </div>
          )}
          <button className="btn primary block" type="submit" style={{ marginTop: 18 }} disabled={busy}>
            {busy ? '잠시만요…' : su ? '가입하기' : '로그인'}
          </button>
        </form>
        {AUTH_MOCK && <p className="mode">체험 모드: 가입 정보는 이 기기에만 저장돼요.</p>}
      </div>
    </>
  )
}
