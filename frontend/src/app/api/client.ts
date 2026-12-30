import { ENV } from '@/shared/config'
import { getAccessToken } from '../auth/supabase'
import { readText } from '../lib/storage'
import type { ApiError } from '../types/api'

const BASE_URL = ENV.apiBase.trim().replace(/\/+$/, '')
export const STORE_ID_KEY = 'domain.storeId'

/** VITE_API_BASE 가 비어 있으면 서버 없이 기기에만 저장하는 체험 모드로 동작한다. */
export const hasServer = !!BASE_URL

export class ApiRequestError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiFail'
    this.status = status
    this.code = code
  }
}

export const getStoreId = () => readText(STORE_ID_KEY)

type ApiInit = Omit<RequestInit, 'body' | 'headers'> & { body?: unknown }

export async function api<T>(path: string, { body, ...init }: ApiInit = {}): Promise<T> {
  if (!hasServer) throw new ApiRequestError(0, 'NO_SERVER', '아직 서버에 연결되지 않았어요.')

  const headers = new Headers()
  const token = await getAccessToken()
  const currentStoreId = getStoreId()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (currentStoreId) headers.set('X-Store-Id', currentStoreId)
  // FormData 는 브라우저가 boundary 를 포함한 Content-Type 을 직접 정한다
  if (!(body instanceof FormData)) headers.set('Content-Type', 'application/json')

  const response = await fetch(`${BASE_URL}/api${path}`, {
    ...init,
    headers,
    body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
  })
  const data = (await response.json().catch(() => ({}))) as T & Partial<ApiError>
  if (!response.ok) {
    throw new ApiRequestError(
      response.status,
      data.error?.code ?? 'SERVER_ERROR',
      data.error?.message ?? `서버 오류가 났어요. (${response.status})`,
    )
  }
  return data
}
