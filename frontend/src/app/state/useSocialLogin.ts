import { toast } from '@/shared/toast'
import { authApi, IS_MOCK_AUTH, PROVIDER_LABELS } from '../auth/auth'
import { store } from './store'
import { useUi } from './ui'

/** 카카오·구글 로그인. 체험 모드가 아니면 외부 로그인 화면으로 이동한다. */
export function useSocialLogin() {
  const { signedIn } = useUi()
  return async (provider: 'kakao' | 'google') => {
    const label = PROVIDER_LABELS[provider]
    try {
      const result = await authApi.oauth(provider, !!store.get().onboarded)
      if (!result || !('user' in result)) return
      if (IS_MOCK_AUTH) toast(`체험 모드라 실제 ${label} 연결 없이 로그인했어요.`)
      void signedIn(result.user)
    } catch {
      toast(`${label} 로그인에 실패했어요. 잠시 후 다시 시도해 주세요.`)
    }
  }
}
