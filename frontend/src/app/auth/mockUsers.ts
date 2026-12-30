/** 체험 모드의 이메일 계정. 이 기기에만 저장하며 실제 인증에는 쓰지 않는다. */
import { readJson, writeJson } from '../lib/storage'

const STORAGE_KEY = 'domain.mockUsers'

type MockUsers = Record<string, { pw: string; marketing: boolean; at: number }>

const loadUsers = () => readJson<MockUsers>(STORAGE_KEY) ?? {}

async function hashPassword(password: string) {
  // crypto.subtle 은 HTTPS 나 localhost 에서만 쓸 수 있다
  if (!crypto.subtle) return `x${password.length}`
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function addMockUser(email: string, password: string, marketing: boolean) {
  const users = loadUsers()
  if (users[email]) throw new Error('이미 가입한 이메일이에요. 로그인해 주세요.')
  writeJson(STORAGE_KEY, { ...users, [email]: { pw: await hashPassword(password), marketing, at: Date.now() } })
}

export async function isValidMockUser(email: string, password: string) {
  const user = loadUsers()[email]
  return !!user && user.pw === (await hashPassword(password))
}
