/** 홈 화면 설치와 마감 알림 */
import { toast } from '@/shared/toast'
import type { AppState } from '../types'
import { dayStats, isOffDay } from './calc'
import { formatTime, now, todayKey } from './date'

const CLOSING_REMINDER_WINDOW_MIN = 90

interface BeforeInstallPromptEvent extends Event {
  prompt: () => void
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let installPrompt: BeforeInstallPromptEvent | null = null

addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  installPrompt = event as BeforeInstallPromptEvent
})

/** 설치 창을 띄우고 사용자에게 보여 줄 결과 문구를 돌려준다. */
export async function promptInstall(): Promise<string> {
  if (installPrompt) {
    installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    installPrompt = null
    return outcome === 'accepted' ? '설치했어요.' : '다음에 설치할 수 있어요.'
  }
  return matchMedia('(display-mode: standalone)').matches
    ? '이미 앱으로 실행 중이에요.'
    : '브라우저 메뉴의 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 누르세요.'
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return 'unsupported'
  }
}

/**
 * 마감 시간이 지났는데 오늘 판매가 비어 있으면 알린다. 알렸으면 true.
 * 앱이 열려 있을 때만 동작한다. 앱을 닫아도 받으려면 서버의 Web Push 가 필요하다.
 */
export async function remindClosing(state: AppState): Promise<boolean> {
  if (!shouldRemindClosing(state)) return false
  const body = '오늘 판매를 1분 만에 입력하고 이익을 확인하세요.'
  toast(`영업 마감 시간이에요. ${body}`)
  try {
    await showNotification(body)
  } catch (error) {
    console.warn('마감 알림을 표시하지 못했습니다.', error)
  }
  return true
}

function shouldRemindClosing(state: AppState) {
  const { notify, close, lastNotified } = state.settings
  const current = now()
  const today = todayKey()
  if (!notify || lastNotified === today || formatTime(current) < close) return false
  if (isOffDay(state, today) || dayStats(state, today).count) return false

  const [closeHour, closeMinute] = close.split(':').map(Number)
  const minutesSinceClose = (current.getHours() - closeHour) * 60 + current.getMinutes() - closeMinute
  return minutesSinceClose <= CLOSING_REMINDER_WINDOW_MIN
}

async function showNotification(body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const registration = await navigator.serviceWorker?.getRegistration()
  if (registration) await registration.showNotification('domain', { body, icon: '/icons/icon-192.png', tag: 'close' })
  else new Notification('domain', { body })
}
