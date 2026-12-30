import { useState, type FormEvent } from 'react'
import { toast } from '@/shared/toast'
import { authApi, IS_MOCK_AUTH, isValidEmail } from '../../auth/auth'
import FieldError from '../../components/FieldError'
import { classNames } from '../../lib/classNames'
import { useUi, type AuthScreen } from '../../state/ui'
import AgreementFields from './AgreementFields'
import { validate, type AuthErrors, type Credentials } from './credentials'

interface Props {
  credentials: Credentials
  onChange: (changes: Partial<Credentials>) => void
}

export default function EmailAuth({ credentials, onChange }: Props) {
  const { auth, setAuth, signedIn } = useUi()
  const [errors, setErrors] = useState<AuthErrors>({})
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { email, password, agreements } = credentials
  const isSignup = auth.tab === 'signup'

  const change = (field: keyof Credentials, changes: Partial<Credentials>) => {
    onChange(changes)
    setErrors({ ...errors, [field]: undefined })
  }

  const selectTab = (tab: AuthScreen['tab']) => {
    setAuth({ tab })
    setErrors({})
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validate(credentials, isSignup)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      const firstInvalid = (['email', 'password'] as const).find((field) => nextErrors[field])
      if (firstInvalid) event.currentTarget.querySelector<HTMLInputElement>(`[name=${firstInvalid}]`)?.focus()
      return
    }

    const address = email.trim()
    setIsSubmitting(true)
    try {
      const result = isSignup
        ? await authApi.signUp(address, password, agreements.marketing)
        : await authApi.signIn(address, password)
      if (!result) return
      if ('confirm' in result) {
        setAuth({ mode: 'main' })
        toast(`${address}로 인증 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요.`)
        return
      }
      void signedIn(result.user)
    } catch (error) {
      setErrors({ form: (error as Error).message || '잠시 후 다시 시도해 주세요.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetPassword = async () => {
    if (!isValidEmail(email)) {
      setErrors({ email: '비밀번호를 재설정할 이메일을 먼저 입력해 주세요.' })
      return
    }
    try {
      await authApi.reset(email)
      toast(`${email}로 비밀번호 재설정 링크를 보냈어요.${IS_MOCK_AUTH ? ' (체험 모드라 실제로 보내지는 않아요)' : ''}`)
    } catch {
      toast('메일을 보내지 못했어요. 이메일을 확인해 주세요.')
    }
  }

  const submitLabel = isSignup ? '가입하기' : '로그인'

  return (
    <div className="auth" style={{ paddingTop: 4 }}>
      <h1 style={{ marginTop: 0 }}>{isSignup ? '이메일로 가입하기' : '이메일 로그인'}</h1>
      <div className="tabs2" role="tablist">
        <button role="tab" aria-selected={isSignup} onClick={() => selectTab('signup')}>
          회원가입
        </button>
        <button role="tab" aria-selected={!isSignup} onClick={() => selectTab('login')}>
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
            aria-invalid={!!errors.email}
            spellCheck={false}
            autoCapitalize="off"
            onChange={(event) => change('email', { email: event.target.value })}
          />
          <FieldError>{errors.email}</FieldError>
        </label>
        <label className="field" style={{ marginTop: 6 }}>
          <span>비밀번호</span>
          <span className="pw">
            <input
              name="password"
              className="inp"
              type={isPasswordVisible ? 'text' : 'password'}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={password}
              placeholder="비밀번호"
              aria-invalid={!!errors.password}
              onChange={(event) => change('password', { password: event.target.value })}
            />
            <button type="button" onClick={() => setIsPasswordVisible(!isPasswordVisible)}>
              {isPasswordVisible ? '숨기기' : '보기'}
            </button>
          </span>
          <small className={classNames('ferr', errors.password && 'bad')}>
            {errors.password || (isSignup && '영문과 숫자를 섞어 8자 이상')}
          </small>
        </label>
        {isSignup ? (
          <AgreementFields
            agreements={agreements}
            error={errors.agreements}
            onChange={(next) => {
              if (next.terms && next.privacy) change('agreements', { agreements: next })
              else onChange({ agreements: next })
            }}
          />
        ) : (
          <div style={{ textAlign: 'right', marginTop: 2 }}>
            <button
              type="button"
              className="link"
              style={{ fontSize: 'var(--hwp-font-headline-2)' }}
              onClick={resetPassword}
            >
              비밀번호를 잊었어요
            </button>
          </div>
        )}
        {errors.form && (
          <div className="banner">
            <div className="warn-t">{errors.form}</div>
          </div>
        )}
        <button className="btn primary block" type="submit" style={{ marginTop: 18 }} disabled={isSubmitting}>
          {isSubmitting ? '잠시만요…' : submitLabel}
        </button>
      </form>
      {IS_MOCK_AUTH && <p className="mode">체험 모드: 가입 정보는 이 기기에만 저장돼요.</p>}
    </div>
  )
}
