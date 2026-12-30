import { createEmptyStore, createFromTemplate } from '../../lib/seed'
import type { AppState, BizKey } from '../../types'

export interface OnboardingForm {
  /** blank 는 템플릿 없이 시작한다는 뜻 */
  bizType: BizKey | 'blank' | null
  bizSub: string
  name: string
  openTime: string
  closeTime: string
  notify: boolean
}

function createBase(current: AppState, bizType: OnboardingForm['bizType']) {
  if (current.onboarded) return structuredClone(current)
  return bizType && bizType !== 'blank' ? createFromTemplate(bizType) : createEmptyStore()
}

/** 온보딩에서 입력한 값으로 가게를 만든다. 이미 쓰던 가게면 기록은 두고 설정만 바꾼다. */
export function createStore(current: AppState, form: OnboardingForm): AppState {
  const { bizType, bizSub, name, openTime, closeTime, notify } = form
  const base = createBase(current, bizType)
  const hasTemplate = bizType && bizType !== 'blank'
  return {
    ...base,
    ...(hasTemplate && { tpl: bizType }),
    user: current.user,
    ocrGuideSeen: current.ocrGuideSeen,
    onboarded: true,
    settings: {
      ...base.settings,
      ...(hasTemplate && { bizSub }),
      store: name.trim() || base.settings.store || '내 가게',
      open: openTime,
      close: closeTime,
      notify: notify || base.settings.notify,
    },
  }
}
