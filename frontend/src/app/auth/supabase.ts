import type { SupabaseClient } from '@supabase/supabase-js'
import { ENV } from '@/shared/config'

/** Supabase 키가 없으면 이 기기 안에서만 로그인을 흉내 내는 체험 모드로 동작한다. */
export const IS_MOCK_AUTH = !ENV.supabaseUrl || !ENV.supabaseAnonKey

let client: SupabaseClient | null = null

/** 체험 모드에서는 라이브러리를 받지 않도록 처음 쓸 때 불러온다. */
export async function getSupabase() {
  if (client) return client
  const { createClient } = await import('@supabase/supabase-js')
  client = createClient(ENV.supabaseUrl, ENV.supabaseAnonKey)
  return client
}

export async function getAccessToken() {
  if (IS_MOCK_AUTH) return null
  const { auth } = await getSupabase()
  const { data } = await auth.getSession()
  return data.session?.access_token ?? null
}
