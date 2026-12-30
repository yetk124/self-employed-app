/**
 * 로그인·가입. 프론트에서 Supabase Auth 를 직접 호출하고, 키가 없으면 체험 모드로 동작한다.
 * 카카오·구글·이메일은 Supabase 대시보드의 Authentication > Providers 에서 켜야 한다.
 */
import type { User as SupabaseUser } from '@supabase/supabase-js'
import type { Provider, User } from '../types'
import { addMockUser, isValidMockUser } from './mockUsers'
import { IS_MOCK_AUTH, getSupabase } from './supabase'

export { IS_MOCK_AUTH }

export const PROVIDER_LABELS: Record<Provider, string> = { kakao: '카카오', google: '구글', email: '이메일' }

/** confirm 은 메일 인증이 필요하다는 뜻, null 은 외부 로그인 화면으로 이동했다는 뜻 */
export type SignResult = { user: User; isNew: boolean } | { confirm: true } | null

const INVALID_CREDENTIALS = '이메일 또는 비밀번호가 맞지 않아요.'
const MOCK_EMAILS = { kakao: 'kakao_user@kakao.com', google: 'owner@gmail.com' }

export const isValidEmail = (value: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
export const isValidPassword = (value: string) => value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value)

const redirectUrl = () => location.origin + location.pathname
const nameFromEmail = (email: string) => email.split('@')[0]
const toEmailUser = (email: string): User => ({ provider: 'email', email, name: nameFromEmail(email) })

function toUser({ email = '', app_metadata, user_metadata }: SupabaseUser): User {
  return {
    provider: (app_metadata?.provider as Provider) || 'email',
    email,
    name: user_metadata?.name || user_metadata?.full_name || nameFromEmail(email),
  }
}

async function signInWithOAuth(provider: 'kakao' | 'google', onboarded: boolean): Promise<SignResult> {
  if (IS_MOCK_AUTH) {
    return {
      user: { provider, email: MOCK_EMAILS[provider], name: `${PROVIDER_LABELS[provider]} 사장님` },
      isNew: !onboarded,
    }
  }
  const { auth } = await getSupabase()
  const { error } = await auth.signInWithOAuth({ provider, options: { redirectTo: redirectUrl() } })
  if (error) throw new Error(error.message)
  return null
}

async function signUp(email: string, password: string, marketing: boolean): Promise<SignResult> {
  if (IS_MOCK_AUTH) {
    await addMockUser(email, password, marketing)
    return { user: toEmailUser(email), isNew: true }
  }
  const { auth } = await getSupabase()
  const { data, error } = await auth.signUp({
    email,
    password,
    options: { data: { marketing }, emailRedirectTo: redirectUrl() },
  })
  if (error) throw new Error(error.message)
  return data.session ? { user: toEmailUser(email), isNew: true } : { confirm: true }
}

async function signIn(email: string, password: string): Promise<SignResult> {
  if (IS_MOCK_AUTH) {
    if (!(await isValidMockUser(email, password))) throw new Error(INVALID_CREDENTIALS)
    return { user: toEmailUser(email), isNew: false }
  }
  const { auth } = await getSupabase()
  const { error } = await auth.signInWithPassword({ email, password })
  if (error) throw new Error(INVALID_CREDENTIALS)
  return { user: toEmailUser(email), isNew: false }
}

async function resetPassword(email: string) {
  if (IS_MOCK_AUTH) return
  const { auth } = await getSupabase()
  const { error } = await auth.resetPasswordForEmail(email, { redirectTo: redirectUrl() })
  if (error) throw new Error(error.message)
}

async function signOut() {
  if (IS_MOCK_AUTH) return
  const { auth } = await getSupabase()
  await auth.signOut()
}

/** 외부 로그인에서 돌아왔거나 세션이 바뀌면 callback 을 호출한다. 구독 해제 함수를 돌려준다. */
async function onSession(callback: (user: User) => void) {
  if (IS_MOCK_AUTH) return () => {}
  const { auth } = await getSupabase()
  const { data } = auth.onAuthStateChange((_event, session) => {
    if (session) callback(toUser(session.user))
  })
  return () => data.subscription.unsubscribe()
}

export const authApi = { oauth: signInWithOAuth, signUp, signIn, reset: resetPassword, signOut, onSession }
