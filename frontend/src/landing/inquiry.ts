import { ENV } from '@/shared/config'

export interface Inquiry {
  type: string
  name: string
  email: string
  biz: string
  message: string
  sentAt: string
}

const STORAGE_KEY = 'domain.inquiry'

/** 서버 주소가 없는 체험 모드에서는 보내지 않고 접수 화면만 보여 준다. */
export async function sendInquiry(inquiry: Inquiry) {
  if (ENV.apiBase) {
    const response = await fetch(`${ENV.apiBase.replace(/\/+$/, '')}/api/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inquiry),
    })
    if (!response.ok) throw new Error(`문의 전송 실패: ${response.status}`)
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(inquiry))
  } catch {
    // 저장하지 못하면 접수 화면에서 요약만 빠진다
  }
}

/** 접수 완료 화면에 보여 줄, 방금 보낸 문의 */
export function readInquiry(): Inquiry | null {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null')
  } catch {
    return null
  }
}
