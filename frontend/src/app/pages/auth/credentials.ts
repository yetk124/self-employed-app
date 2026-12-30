import { isValidEmail, isValidPassword } from '../../auth/auth'

export interface Agreements {
  terms: boolean
  privacy: boolean
  marketing: boolean
}

export interface Credentials {
  email: string
  password: string
  agreements: Agreements
}

export type AuthErrors = Partial<Record<'email' | 'password' | 'agreements' | 'form', string>>

export const EMPTY_CREDENTIALS: Credentials = {
  email: '',
  password: '',
  agreements: { terms: false, privacy: false, marketing: false },
}

const hasRequiredAgreements = ({ terms, privacy }: Agreements) => terms && privacy

function validatePassword(password: string, isSignup: boolean) {
  if (isSignup && !isValidPassword(password)) return '비밀번호는 영문과 숫자를 섞어 8자 이상으로 만들어 주세요.'
  return password ? undefined : '비밀번호를 입력해 주세요.'
}

/** 문제가 없는 항목은 결과에 넣지 않는다. */
export function validate({ email, password, agreements }: Credentials, isSignup: boolean): AuthErrors {
  const errors: AuthErrors = {}
  const passwordError = validatePassword(password, isSignup)
  if (!isValidEmail(email.trim())) errors.email = '이메일 형식을 확인해 주세요. 예: owner@example.com'
  if (passwordError) errors.password = passwordError
  if (isSignup && !hasRequiredAgreements(agreements)) errors.agreements = '필수 항목에 동의해야 가입할 수 있어요.'
  return errors
}
